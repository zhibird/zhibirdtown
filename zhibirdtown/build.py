"""Package, inspect or verify an offline edition from the public records."""

from __future__ import annotations

import argparse
import csv
import io
import json
from collections import Counter

from claimtown.gallery import boats
from claimtown.protocol import digest, load, require

from .compiler import check_book
from .couriers import COURIERS, verify_couriers
from .interviews import QUESTIONS, verify_chats
from .night import NIGHT, verify_night
from .story import BOOK, CAST, IDS, ROOT, start, step

GAME = ROOT / "game"
OUTCOMES = ROOT / "stories" / "routes.csv"
GOALS = (
    dict(read=6, votes=6, lights=4),
    dict(read=6, votes=6, lights=6),
    dict(read=6, votes=6, lights=7),
)


def meets(outcome, goal):
    return (
        outcome["correct"] >= goal["votes"]
        and outcome["informed"] >= goal["read"]
        and outcome["lights"] >= goal["lights"]
    )


def report(results):
    return dict(
        full=sum(t["informed"] == 6 for t in results.values()),
        consensus=sum(t["correct"] == 6 for t in results.values()),
        wins=[sum(meets(row, target) for row in results.values()) for target in GOALS],
        maximum=max(row["lights"] for row in results.values()),
        byLights=dict(sorted(Counter(t["lights"] for t in results.values()).items())),
    )


def bundle(book, pages):
    actors = load(ROOT / "scenarios" / "wager.zh.json")["agents"]
    require(all(actors[i]["links"] == CAST[i]["links"] for i in IDS), "contacts changed")
    return dict(
        actors={
            i: {
                "name": CAST[i]["name"],
                "zh": actors[i]["name"],
                "role": CAST[i]["role"],
                "roleZh": actors[i]["role"],
                "links": CAST[i]["links"],
            }
            for i in IDS
        },
        meta={
            "version": book["format"],
            "model": book["model"],
            "id": digest(book),
            "calls": sum(book["attempts"]),
            "counts": book["stages"],
        },
        actions=book["actions"],
        pages=pages,
        goals=GOALS,
        report=report(book["results"]),
        ledger=boats(ROOT / "scenarios" / "manifest.csv"),
    )


def add_chats(data, book, chats):
    lookup = verify_chats(chats, book)
    index = {k: i for i, k in enumerate(chats["lines"])}
    data["conversations"] = list(chats["lines"].values())
    data["morning"] = {r: [index[k] for k in row] for r, row in lookup.items()}
    data["meta"]["interviews"] = len(index)
    data["meta"]["chatEdition"] = digest(chats)


def night_bundle(data, book, night):
    """Rebuild handoff inventories from the story, not from a reported vote."""
    verify_night(night)
    states = {"": start()}
    index = {}
    for path, keys in data["pages"].items():
        if path.endswith("!"):
            continue
        actions = {actor: data["actions"][keys[n]] for n, actor in enumerate(IDS)}
        s = step(states[path[:-1]], path[-1], len(path) - 1, actions)
        if len(path) < 3:
            states[path] = s
            continue
        final = book["results"][path]
        mask = sum(1 << j for j, person in enumerate(IDS) if s[person]["holds"])
        require(bin(mask).count("1") == final["informed"], "incorrect night inventory")
        index[path] = [mask, final["lights"], final["votes"]]
    require(set(index) == set(book["results"]), "missing crossover")
    return dict(
        actors=data["actors"],
        starts=index,
        target=8,
        policies=night["policies"],
        ledger=data["ledger"],
        meta={
            "version": night["format"],
            "id": digest(night),
            "model": night["model"],
            "calls": sum(night["attempts"].values()),
        },
    )


def pack(data, *, night=False):
    shell = (GAME / ("night.in" if night else "index.in")).read_text(encoding="utf-8")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")
    source = {
        "STYLE": GAME / "town.css",
        "ART": ROOT / "web" / "island.js",
        "WORLD": GAME / ("night-world.js" if night else "world.js"),
        "SCENE": GAME / "scene.js",
        "PLAY": GAME / ("night.js" if night else "play.js"),
    }
    for name, path in source.items():
        tag = "@@" + name + "@@"
        require(shell.count(tag) == 1, "missing template element")
        body = path.read_text(encoding="utf-8")
        if name == "STYLE" and night:
            body += "\n" + (GAME / "night.css").read_text(encoding="utf-8")
        shell = shell.replace(tag, body)
    require(shell.count("@@DATA@@") == 1, "missing data element")
    return shell.replace("@@DATA@@", payload)


def table(book):
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(
        [
            "route",
            "informed",
            "mist_votes",
            "lanterns",
            "ballots_a_to_f",
            "standard",
            "hard",
            "expert",
        ]
    )
    for route, rec in sorted(book["results"].items()):
        writer.writerow(
            [
                route,
                rec["informed"],
                rec["correct"],
                rec["lights"],
                rec["votes"],
                *[int(meets(rec, g)) for g in GOALS],
            ]
        )
    return out.getvalue()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true")
    opts = p.parse_args()
    book = load(BOOK)
    pages = check_book(book, with_index=True)
    data = bundle(book, pages)
    add_chats(data, book, load(QUESTIONS))
    data["guests"] = load(COURIERS)
    verify_couriers(book, data["guests"])
    live = night_bundle(data, book, load(NIGHT))
    require(all(n > 0 for n in data["report"]["wins"]), "unwinnable target")
    page = pack(data)
    for path, text in [
        (ROOT / "index.html", page),
        (OUTCOMES, table(book)),
        (ROOT / "night.html", pack(live, night=True)),
    ]:
        if opts.check:
            require(path.read_text(encoding="utf-8") == text, "stale " + path.name)
        else:
            path.write_text(text, encoding="utf-8")
    print("OK", len(book["results"]), "routes,", len(book["actions"]), "recorded decisions.")
    print("Successful routes by goal:", data["report"]["wins"])


if __name__ == "__main__":
    main()
