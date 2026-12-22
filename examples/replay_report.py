"""Read the public JSONL from a file or stdin. No imports from the game."""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path


def report(stream):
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
        totals = stats.setdefault(row["run"], Counter())
        totals["turns"] += 1
        totals["notes"] += int(row["visitor"] is not None)
        for event in row["events"]:
            move = row["choices"][event["who"]]
            totals["decisions"] += 1
            if move["to"] == "here":
                totals["spoken"] += 1
                totals["unheard"] += int(not event["heard"])
            if move["job"] == "show":
                totals["tried"] += 1
                totals["screened"] += int(event["ok"])
    return stats


def main():
    reader = argparse.ArgumentParser(description=__doc__)
    reader.add_argument("file", type=Path, nargs="?")
    args = reader.parse_args()
    if args.file:
        with args.file.open(encoding="utf8") as f:
            stats = report(f)
    else:
        stats = report(sys.stdin)
    measures = ["turns", "decisions", "notes", "spoken", "unheard", "tried", "screened"]
    print("run", *measures, sep="\t")
    for run, counts in stats.items():
        print(run, *(counts[k] for k in measures), sep="\t")


if __name__ == "__main__":
    main()
