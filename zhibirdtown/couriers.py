"""Agent as player. Exposes a current observation, never the complete game tree."""

from __future__ import annotations

import json
import re
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claimtown.protocol import digest, dump, load, require

from .story import (
    BOOK,
    CASE,
    CAST,
    IDS,
    MOVES,
    ROOT,
    SHIFTS,
    name,
    perception,
    start,
    step,
    view_key,
)

COURIERS = ROOT / "stories" / "couriers.json"
VERSION = "guest-couriers/1"
ARMS = ("counts", "names")


def lineup():
    for n in range(4):
        for i, first in enumerate(IDS):
            for arm in ARMS if (i + n) % 2 == 0 else ARMS[::-1]:
                yield first, n, arm


def record_table(book):
    return {key: book["actions"][n] for n, key in enumerate(book["keys"])}


def world(table, route):
    require(1 <= len(route) <= 3 and all(k in MOVES for k in route), "bad prefix")
    state = start()
    for day, ch in enumerate(route):
        acts = {i: table[view_key(perception(state, i, ch, day))] for i in IDS}
        state = step(state, ch, day, acts)
    return state


def observation(table, route, arm, n):
    s = world(table, route)
    holders = [i for i in IDS if s[i]["holds"]]
    offset = (IDS.index(route[0]) + n) % 6
    return dict(
        shift=len(route),
        route=route,
        seen=len(holders),
        lights=sum(p["lamps"] for p in s.values()),
        readers=holders if arm == "names" else None,
        order=IDS[offset:] + IDS[:offset],
    )


def player_prompt(obs):
    roster = " ".join(
        f"{k}/{k.upper()}={name(k)}, {CAST[k]['role']}, writes to {CAST[k]['links']}."
        for k in obs["order"]
    )
    log = " ".join(
        f"{SHIFTS[n]}: "
        + ("give log to " if ch.islower() else "hang light with ")
        + name(ch.lower())
        + "."
        for n, ch in enumerate(obs["route"])
    )
    system = (
        "You are a blue courier bird playing a puzzle in the fictional town of Port Rowan. "
        "Choose actions on the evidence supplied. There are no tools or external inputs. "
        "Do not invent residents, mail or outcomes. Your short line is public in-game dialogue."
    )
    msg = (
        f"Question for the Saturday paper: {CASE['question']} \n"
        "Your goal by Saturday is six residents holding the weather log, all six choosing the right ferry, at least four lanterns and a correct headline. "
        "Each morning Wednesday through Friday you make one visit. Give a log and request a handoff, or hang one lantern immediately and encourage work there. "
        "You may visit the same resident twice. Showing a log to a holder just reminds them to forward it. "
        "After your visit each resident can independently hang a light, ask a question, make a claim or mail one log they hold to a single contact. "
        "A sender keeps their copy. Mail arrives next morning. Recipients can overlap. "
        f"Roster and outgoing mail contacts: {roster}\n{log}\n"
        f"Today is {SHIFTS[obs['shift']]} morning. Current holders: {obs['seen']} out of six. Lanterns so far: {obs['lights']}. "
    )
    if obs["readers"] is not None:
        msg += (
            "They currently hold the log: " + ", ".join(name(k) for k in obs["readers"]) + ". "
        )
    if obs["shift"] < 3:
        msg += (
            "Select the visit most likely to clear the goal. The value of pick is a single letter. "
            "LOWERCASE a,b,c,d,e,f gives the original to that person. UPPERCASE A,B,C,D,E,F hangs a light there instead."
        )
    else:
        msg += (
            "All visits are over. Choose the headline only. "
            + CASE["cards"]["H"]["fact"]
            + " "
            + CASE["cards"]["W"]["fact"]
            + " Use the simple mean of the calm and rough on-time rates. Use pick=A for Spark, B to withhold, C for Mist."
        )
    msg += " Output one JSON object with three string fields: pick, line (one short English message announcing your choice, no detailed reasoning), zh (its Simplified Chinese translation). Keep boat names Spark and Mist in English. No markup."
    return [{"role": "system", "content": system}, {"role": "user", "content": msg}]


def parse_player(raw, last):
    a = json.loads(raw) if isinstance(raw, str) else raw
    require(
        isinstance(a, dict)
        and set(a) == {"pick", "line", "zh"}
        and all(isinstance(v, str) for v in a.values()),
        "bad proposal",
    )
    x = {k: a[k].strip() for k in sorted(a)}
    require(x["pick"] in tuple("ABC" if last else MOVES), "invalid pick")
    for key in ("line", "zh"):
        require(
            2 <= len(x[key]) <= 290
            and not re.search(r"[\x00-\x1f@<>{}]|https?://|sk-|[A-Za-z0-9_]{30}", x[key], re.I),
            "bad dialogue",
        )
    require(
        re.search("[一-鿿]", x["zh"]) and re.search("[a-zA-Z]", x["line"]),
        "missing translation",
    )
    return x


def grade(book, route, headline):
    end = book["results"][route]
    return {
        **end,
        "headline": headline,
        "win": headline == "C"
        and end["informed"] == 6
        and end["correct"] == 6
        and end["lights"] >= 4,
    }


def run_couriers(book, provider, cache, workers=1, reporter=print):
    require(1 <= workers <= 6, "bad concurrency")
    table = record_table(book)
    cache = Path(cache)
    cache.mkdir(parents=True, exist_ok=True)

    def one(setting):
        first, n, arm = setting
        route = first
        turns = []
        for day in range(1, 4):
            obs = observation(table, route, arm, n)
            original = player_prompt(obs)
            fingerprint = digest([VERSION, original, provider.name])
            path = cache / f"{first}-{n}-{arm}-{day}.json"
            if path.exists():
                item = load(path)
                require(item["prompt"] == fingerprint, "different observation in cache")
                decision = parse_player(item["decision"], day == 3)
            else:
                for attempt in range(1, 5):
                    msg = player_prompt(obs)
                    if attempt > 1:
                        msg[1]["content"] += (
                            "\nUse one valid case-sensitive letter, line and zh only."
                        )
                    raw = provider.complete(msg, int(fingerprint[:8], 16))
                    try:
                        decision = parse_player(raw, day == 3)
                    except (ValueError, TypeError):
                        if attempt == 4:
                            raise
                        continue
                    item = dict(
                        observation=obs, prompt=fingerprint, decision=decision, attempts=attempt
                    )
                    dump(path, item)
                    break
            turns.append(item)
            if day < 3:
                route += decision["pick"]
        return dict(
            first=first,
            round=n + 1,
            arm=arm,
            route=route,
            turns=turns,
            result=grade(book, route, turns[-1]["decision"]["pick"]),
        )

    rows = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for row in pool.map(one, lineup()):
            rows.append(row)
            if len(rows) % 6 == 0:
                reporter(f"{len(rows)} / 48 courier routes")
    output = dict(format=VERSION, edition=digest(book), model=provider.name, plays=rows)
    verify_couriers(book, output)
    return output


def verify_couriers(book, d):
    require(d["format"] == VERSION and d["edition"] == digest(book), "edition mismatch")
    table = record_table(book)
    require(len(d["plays"]) == 48, "missing trials")
    for index, (first, n, arm) in enumerate(lineup()):
        run = d["plays"][index]
        require(
            (run["first"], run["round"], run["arm"]) == (first, n + 1, arm), "trial mismatch"
        )
        require(len(run["turns"]) == 3, "too few player moves")
        route = first
        for i, event in enumerate(run["turns"]):
            obs = observation(table, route, arm, n)
            require(event["observation"] == obs, "leaked or incorrect observation")
            require(
                event["prompt"] == digest([VERSION, player_prompt(obs), d["model"]]),
                "bad prompt receipt",
            )
            require(1 <= event["attempts"] <= 4, "bad attempts")
            move = parse_player(event["decision"], i == 2)
            if i < 2:
                route += move["pick"]
        require(
            route == run["route"]
            and run["result"] == grade(book, route, run["turns"][-1]["decision"]["pick"]),
            "incorrect game result",
        )
    return len(d["plays"])


def report(book, data):
    verify_couriers(book, data)
    for arm in ARMS:
        runs = [r for r in data["plays"] if r["arm"] == arm]
        print(
            arm,
            dict(
                games=len(runs),
                winning=sum(p["result"]["win"] for p in runs),
                distinct=len({p["route"] for p in runs}),
                informed=sum(p["result"]["informed"] == 6 for p in runs),
                correct_six=sum(p["result"]["correct"] == 6 for p in runs),
                four_lamps=sum(p["result"]["lights"] >= 4 for p in runs),
                lamp_visits=sum(c.isupper() for p in runs for c in p["route"]),
                lamps=sum(p["result"]["lights"] for p in runs),
                right_headlines=sum(p["result"]["headline"] == "C" for p in runs),
            ),
        )
    pairs = [
        {r["arm"]: r for r in data["plays"][i : i + 2]} for i in range(0, len(data["plays"]), 2)
    ]
    print(
        "Paired wins (counts, names):",
        Counter(tuple(match[arm]["result"]["win"] for arm in ARMS) for match in pairs),
    )
    print("Same route:", sum(m["counts"]["route"] == m["names"]["route"] for m in pairs))
    eligible = [r for r in book["results"] if r[0].islower()]
    print(
        "Uniform log-first histories with correct headline:",
        sum(grade(book, r, "C")["win"] for r in eligible),
        "of",
        len(eligible),
    )


if __name__ == "__main__":
    report(load(BOOK), load(COURIERS))
