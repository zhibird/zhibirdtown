"""Reproduce the fictional ferry result from the four public count rows."""

import csv
import json
from fractions import Fraction as F
from pathlib import Path

base = Path(__file__).parent


def rates(path=base / "manifest.csv"):
    with path.open(encoding="utf-8", newline="") as f:
        table = list(csv.DictReader(f))
    groups = {(r["boat"], r["water"]): (int(r["on_time"]), int(r["total"])) for r in table}
    assert len(table) == len(groups) == 4 and all(0 <= x <= n and n for x, n in groups.values())
    summary = {}
    for boat in ["Spark", "Mist"]:
        (x, n), (y, m) = groups[boat, "calm"], groups[boat, "rough"]
        summary[boat] = {
            "all": F(x + y, n + m),
            "calm": F(x, n),
            "rough": F(y, m),
            "equal mix": (F(x, n) + F(y, m)) / 2,
        }
    return summary


def difference(s):
    return {k: s["Spark"][k] - s["Mist"][k] for k in s["Spark"]}


if __name__ == "__main__":
    r = rates()
    for boat, s in r.items():
        print(boat, {k: f"{float(x):.1%}" for k, x in s.items()})
    delta = difference(r)
    print(
        "Spark minus Mist (percentage points)",
        {k: round(float(x) * 100, 1) for k, x in delta.items()},
    )
    assert delta == {
        "all": F(1, 2),
        "calm": -F(1, 10),
        "rough": -F(7, 100),
        "equal mix": -F(17, 200),
    }
    cards = json.loads((base / "ferry.json").read_text())["cards"]
    for d in r.values():
        assert f"{float(d['all']):.1%}" in cards["H"]["fact"]
        for w in ["rough", "calm"]:
            assert f"{float(d[w]):.0%}" in cards["W"]["fact"]
