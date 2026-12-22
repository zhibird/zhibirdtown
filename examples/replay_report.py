"""Read the public JSONL from a file or stdin. No imports from the game."""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path


def report(stream, days=None, words=()):
    seen = set()
    stats = {}
    for raw in stream:
        if not raw.strip():
            continue
        row = json.loads(raw)
        key = row["run"], row["turn"]
        if key in seen:
            raise ValueError("duplicate turn")
        seen.add(key)
        if days and not days[0] <= row["day"] <= days[1]:
            continue
        totals = stats.setdefault(row["run"], Counter())
        totals["together"] += int(len({e["site"] for e in row["events"]}) == 1)
        totals["turns"] += 1
        totals["notes"] += int(row["visitor"] is not None)
        for event in row["events"]:
            move = row["choices"][event["who"]]
            totals["decisions"] += 1
            if move["to"] == "here":
                totals["spoken"] += 1
                totals["unheard"] += int(not event["heard"])
            if move["to"] in row["choices"]:
                totals["letters"] += 1
            if move["to"] == "town":
                totals["board"] += 1
            if event["ok"] and event["job"] in ("put", "give", "take", "fit"):
                totals["props"] += 1
            for word in words:
                totals["say/" + word] += int(word in move["say"])
            if move["job"] == "show":
                totals["tried"] += 1
                totals["screened"] += int(event["ok"])
    return stats


def main():
    reader = argparse.ArgumentParser(description=__doc__)
    reader.add_argument("file", type=Path, nargs="?")
    reader.add_argument(
        "--days",
        nargs=2,
        type=int,
        metavar=("FIRST", "LAST"),
        help="Restrict to these harbor days, inclusive.",
    )
    reader.add_argument(
        "--word",
        action="append",
        default=[],
        help="Count lines containing this exact text in say. Repeat for multiple terms.",
    )
    args = reader.parse_args()
    if args.days and not 1 <= args.days[0] <= args.days[1]:
        reader.error("Use positive day numbers in order.")
    terms = list(dict.fromkeys(args.word))
    if any(not t.strip() or any(ord(c) < 32 for c in t) for t in terms):
        reader.error("Choose nonempty plain text.")
    if args.file:
        with args.file.open(encoding="utf8") as f:
            stats = report(f, args.days, terms)
    else:
        stats = report(sys.stdin, args.days, terms)
    measures = [
        "turns",
        "decisions",
        "notes",
        "spoken",
        "unheard",
        "letters",
        "board",
        "together",
        "props",
        "tried",
        "screened",
        *["say/" + t for t in terms],
    ]
    print("run", *measures, sep="\t")
    for run, counts in stats.items():
        print(run, *(counts[k] for k in measures), sep="\t")


if __name__ == "__main__":
    main()
