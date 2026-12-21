"""Compile or check a finite society, without replaying API calls for shared views."""

from __future__ import annotations

import json
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claimtown.protocol import digest, dump, load, require

from .story import (
    BOOK,
    CASE,
    IDS,
    MOVES,
    REVISION,
    endings,
    parse,
    perception,
    prompt,
    start,
    step,
    view_key,
)


def groups(states, shift):
    """Group identical local views across every still possible history."""
    unique, links = {}, {}
    for path, state in states.items():
        for move in MOVES if shift < 3 else [""]:
            keys = []
            for actor in IDS:
                view = perception(state, actor, move, shift)
                key = view_key(view)
                if key in unique:
                    require(unique[key] == view, "view collision")
                else:
                    unique[key] = view
                keys.append(key)
            links[path + move] = keys
    return unique, links


def resolve(states, shift, links, actions):
    next_states = {}
    for path, keys in links.items():
        rows = {i: actions[keys[n]] for n, i in enumerate(IDS)}
        if shift == 3:
            next_states[path] = endings(states[path], rows)
        else:
            next_states[path] = step(states[path[:-1]], path[-1], shift, rows)
    return next_states


def one_view(provider, key, view, folder, max_attempts=5):
    file = folder / (key + ".json")
    if file.is_file():
        obj = load(file)
        require(
            obj["model"] == provider.name
            and obj["view"] == key
            and obj["prompt"] == digest(prompt(view)),
            "stale local view",
        )
        parse(obj["action"], view)
        return obj
    messages = prompt(view)
    receipt = dict(view=key, model=provider.name, prompt=digest(messages))
    for n in range(max_attempts):
        text = provider.complete(messages, int(key[:8], 16))
        try:
            action = parse(text, view)
        except (ValueError, TypeError) as error:
            if n == max_attempts - 1:
                raise RuntimeError(f"unresolved action {key[:12]}: {error}") from error
            # Do not feed model-supplied text or malformed JSON back as instructions.
            messages = prompt(view)
            messages[1]["content"] += (
                "\nTry again. Use eight short fields and valid JSON. Check job, vote, mood, to, and the two language pairs. No numbers or resident names in dialogue."
            )
            continue
        obj = {**receipt, "attempts": n + 1, "action": action}
        dump(file, obj)
        return obj
    raise RuntimeError("no attempts")


def compile_book(provider, folder, through=3, workers=1, reporter=print):
    """Generate with bounded concurrency. A fully validated entry is its own checkpoint."""
    require(0 <= through <= 3 and 1 <= workers <= 8, "bad stage or concurrency")
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    signatures, actions, receipts, stages = [], {}, [], []
    states = {"": start()}
    for shift in range(through + 1):
        views, links = groups(states, shift)
        reporter(f"Shift {shift}: {len(links)} branches, {len(views)} distinct local views")

        def fetch(pair, cache=folder):
            key, view = pair
            return one_view(provider, key, view, cache)

        tasks = list(views.items())
        for begin in range(0, len(tasks), workers * 2):
            batch = tasks[begin : begin + workers * 2]
            with ThreadPoolExecutor(max_workers=workers) as pool:
                for item in pool.map(fetch, batch):
                    signatures.append(item["view"])
                    actions[item["view"]] = item["action"]
                    receipts.append(item["attempts"])
            if begin % (workers * 20) == 0 or begin + len(batch) == len(tasks):
                reporter(f"Shift {shift}: {begin + len(batch)}/{len(tasks)} ready")
        states = resolve(states, shift, links, actions)
        stages.append(len(views))
    story = {
        "format": REVISION,
        "case": digest(CASE),
        "model": provider.name,
        "stages": stages,
        "attempts": receipts,
        "keys": signatures,
        "actions": [actions[k] for k in signatures],
    }
    if through == 3:
        story["results"] = states
    return story


def check_book(book, with_index=False):
    """Recompute every player branch, actor view, transfer and final tally."""
    require(
        book["format"] == REVISION and book["case"] == digest(CASE), "wrong case or protocol"
    )
    require(
        len(book["keys"])
        == len(book["actions"])
        == len(book["attempts"])
        == sum(book["stages"])
        and len(set(book["keys"])) == len(book["keys"]),
        "bad book length",
    )
    require(
        all(isinstance(n, int) and 1 <= n <= 5 for n in book["attempts"]), "bad attempt count"
    )
    table = {k: book["actions"][n] for n, k in enumerate(book["keys"])}
    indices = {k: i for i, k in enumerate(book["keys"])}
    staged, pages = [], {}
    states = {"": start()}
    for shift in range(4):
        views, links = groups(states, shift)
        for key, view in views.items():
            require(key in table, "missing information set")
            require(parse(table[key], view) == table[key], "noncanonical action")
        staged.append(len(views))
        if with_index:
            for path, keys in links.items():
                pages[path + ("!" if shift == 3 else "")] = [indices[key] for key in keys]
        states = resolve(states, shift, links, table)
    require(staged == book["stages"] and len(states) == len(MOVES) ** 3, "bad branch counts")
    require(states == book["results"], "incorrect end state")
    if with_index:
        return pages
    return {
        "shift_views": staged,
        "views": len(table),
        "requests": sum(book["attempts"]),
        "routes": len(states),
        "all_read": sum(t["informed"] == 6 for t in states.values()),
        "all_correct": sum(t["correct"] == 6 for t in states.values()),
        "lamp_counts": dict(sorted(Counter(t["lights"] for t in states.values()).items())),
    }


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else BOOK
    print(json.dumps(check_book(load(source)), indent=2))
