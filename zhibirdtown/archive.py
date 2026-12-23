"""Build a single offline player for the five ferry experiments."""

from __future__ import annotations

import argparse
import json

from claimtown.gallery import LABELS, validate_block
from claimtown.protocol import load, require

from .build import GAME, add_chats, bundle, night_bundle
from .compiler import check_book
from .couriers import COURIERS, verify_couriers
from .interviews import QUESTIONS
from .night import NIGHT
from .story import BOOK, CASE, ROOT

OUT = ROOT / "archive.html"


def data():
    # Use the same checks and table indexes as the playable day and night editions.
    book = load(BOOK)
    day = bundle(book, check_book(book, with_index=True))
    chats = load(QUESTIONS)
    add_chats(day, book, chats)
    night = night_bundle(day, book, load(NIGHT))
    guests = load(COURIERS)
    require(verify_couriers(book, guests) == 48, "missing courier games")
    blocks = {}
    letters = load(ROOT / "scenarios/letters.zh.json")
    used = set()
    for label in LABELS:
        block = load(ROOT / f"replays/{label}.json")
        validate_block(CASE, block, label)
        # Keep shared days once. The stored public outcomes include today's mail.
        common = CASE["fork"]["day"] - 1
        runs = {who: branch["tail"] for who, branch in block["tails"].items()}
        runs["all"] = block["open"][common:]
        blocks[label] = {"shared": block["open"][:common], "runs": runs}
        for path in [blocks[label]["shared"], *runs.values()]:
            for events in path:
                used.update(entry["say"] for entry in events)
    require(set(letters) == used, "unmatched captions")
    zh = load(ROOT / "scenarios/wager.zh.json")
    return {
        "version": "festival-archive/1",
        "day": day,
        "night": {"policies": night["policies"], "target": night["target"]},
        "plays": guests["plays"],
        "weeks": blocks,
        "letters": letters,
        "cards": {k: [v["title"], zh["cards"][k]["title"]] for k, v in CASE["cards"].items()},
        "decisionKeys": book["keys"],
        "chatKeys": list(chats["lines"]),
    }


def render():
    html = (GAME / "archive.in").read_text(encoding="utf8")
    for tag, path in {
        "ART": ROOT / "web/island.js",
        "SCENE": GAME / "scene.js",
        "DAY": GAME / "world.js",
        "NIGHT": GAME / "night-world.js",
        "RECORDS": GAME / "archive.js",
        "VIEW": GAME / "projection.js",
        "CSS": GAME / "archive.css",
    }.items():
        slot = "@@" + tag + "@@"
        require(html.count(slot) == 1, "bad template")
        html = html.replace(slot, path.read_text(encoding="utf8"))
    raw = json.dumps(data(), ensure_ascii=False, separators=(",", ":"))
    raw = raw.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")
    require(html.count("@@ARCHIVE@@") == 1, "missing archive")
    return html.replace("@@ARCHIVE@@", raw)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    content = render()
    if args.check:
        require(OUT.read_text(encoding="utf8") == content, "archive.html is out of date")
    else:
        OUT.write_text(content, encoding="utf8")
    print(f"{OUT.name} · {len(content.encode()):,} bytes")


if __name__ == "__main__":
    main()
