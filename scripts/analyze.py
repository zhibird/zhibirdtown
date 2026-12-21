"""Count paired switches in the shipped three-day story. No model or network."""

import csv
import itertools
from collections import Counter
from pathlib import Path


def load_routes():
    path = Path(__file__).resolve().parents[1] / "stories" / "routes.csv"
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    data = {r["route"]: r for r in rows}
    expected = {"".join(s) for s in itertools.product("abcdefABCDEF", repeat=3)}
    if len(data) != len(rows) or set(data) != expected:
        raise ValueError("incomplete route grid")
    return data


def tally(data):
    by_log_visits = {n: Counter() for n in range(4)}
    pairs = [Counter() for _ in range(3)]
    exceptions = []
    for route, record in data.items():
        group = by_log_visits[sum(c.islower() for c in route)]
        group["total"] += 1
        group["full"] += record["informed"] == "6"
        for goal in ["standard", "hard", "expert"]:
            group[goal] += int(record[goal])
        for day, c in enumerate(route):
            if not c.islower():
                continue
            other = route[:day] + c.upper() + route[day + 1 :]
            delta = int(data[other]["informed"]) - int(record["informed"])
            delta_lamps = int(data[other]["lanterns"]) - int(record["lanterns"])
            pairs[day]["gain" if delta > 0 else "loss" if delta < 0 else "tie"] += 1
            pairs[day]["fewer_lights"] += delta_lamps < 0
            if delta > 0:
                exceptions.append((route, other, delta, delta_lamps))
    return by_log_visits, pairs, sorted(exceptions)


if __name__ == "__main__":
    visits, differences, outliers = tally(load_routes())
    print("Log visits | Routes | Full reach | 4 lights | 6 lights | 7 lights")
    for n, r in visits.items():
        print(n, *[r[k] for k in ("total", "full", "standard", "hard", "expert")], sep=" | ")
    print("\nReplace one log visit with a light for the same resident.")
    print("Day | More holders | Same holders | Fewer holders | Fewer lights")
    for d, row in enumerate(differences):
        print(
            ("Wed", "Thu", "Fri")[d],
            *[row[k] for k in ("gain", "tie", "loss", "fewer_lights")],
            sep=" | ",
        )
    print("\nAll pairs where a light instead of a log improved reach")
    for first, second, n, m in outliers:
        print(first, "->", second, f"readers {n:+d}, lights {m:+d}")
