"""Build the public gallery from audited, deduplicated archives.

Run from a checkout: python -m claimtown.gallery
No model calls, even when the live dependencies are installed.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
from copy import deepcopy
from pathlib import Path

from .protocol import audit, digest, load, require
from .viewer import build_html

ROOT = Path(__file__).resolve().parent.parent
LABELS = ("17", "31", "89")
IDS = "abcdef"


def compact_path(run):
    audit(run)
    fork = run["case"]["fork"]["day"]
    return {
        "meta": run["meta"],
        "caseHash": run["caseHash"],
        "hash": digest(run),
        "tail": run["paths"]["quiet"][fork - 1 :],
    }


def expand(case, block, first):
    c = deepcopy(case)
    c["fork"]["first"] = first
    sub = block["tails"][first]
    shared = block["open"]
    run = {
        "format": "claimtown/1",
        "case": c,
        "meta": sub["meta"],
        "caseHash": sub["caseHash"],
        "paths": {"open": shared, "quiet": shared[: c["fork"]["day"] - 1] + sub["tail"]},
    }
    audit(run)
    require(digest(run) == sub["hash"], "different replay digest")
    return run


def validate_block(c, group, label):
    require(set(group["tails"]) == set(IDS), "expected all six first readers")
    reference = expand(c, group, c["fork"]["first"])
    for first in IDS:
        run = expand(c, group, first)
        require(str(run["meta"]["seed"]) == label, "run ID mismatch")
        require(run["meta"]["model"] == reference["meta"]["model"], "different model")
        if first != c["fork"]["first"]:
            require(run["meta"]["sharedWith"] == digest(reference), "wrong reference")
    return reference


def summary(r):
    card = r["case"]["fork"]["card"]
    rows = []
    for s, path in r["paths"].items():
        e = path[-1]
        rows.append(
            dict(
                seed=r["meta"]["seed"],
                side=s,
                seen=sum(card in i["known"] for i in e),
                correct=sum(i["vote"] == "C" for i in e),
                both=sum(i["vote"] == "C" and card in i["known"] for i in e),
            )
        )
    return rows


def outcomes(root=ROOT):
    """One row per recorded day and release policy. Count the public path once."""
    case = load(root / "scenarios" / "wager.json")
    key = case["fork"]["card"]
    result = io.StringIO()
    writer = csv.writer(result, lineterminator="\n")
    writer.writerow(
        [
            "replicate",
            "first",
            "day",
            "log_holders",
            "mist_votes",
            "mist_among_holders",
            "undecided",
            "spark_votes",
            "log_copies_sent",
            "holder_vote_mismatches",
        ]
    )
    for label in LABELS:
        block = load(root / "replays" / f"{label}.json")
        validate_block(case, block, label)
        for first in IDS:
            paths = expand(case, block, first)["paths"]
            policies = [("quiet", case["agents"][first]["name"])]
            if first == case["fork"]["first"]:
                policies.append(("open", "Everyone"))
            for side, name in policies:
                for day, events in enumerate(paths[side], 1):
                    holders = {e["id"] for e in events if key in e["known"]}
                    mist = {e["id"] for e in events if e["vote"] == "C"}
                    writer.writerow(
                        [
                            label,
                            name,
                            day,
                            len(holders),
                            len(mist),
                            len(holders & mist),
                            sum(e["vote"] == "B" for e in events),
                            sum(e["vote"] == "A" for e in events),
                            sum(e["card"] == key for e in events),
                            len(holders ^ mist),
                        ]
                    )
    return result.getvalue()


def boats(path):
    with path.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    result = []
    for name, code in [("Spark", "A"), ("Mist", "C")]:
        data = {
            r["water"]: [int(r["on_time"]), int(r["total"])] for r in rows if r["boat"] == name
        }
        result.append(dict(name=name, code=code, **data))
    return result


def gallery(root=ROOT):
    source = root / "scenarios"
    c = load(source / "wager.json")
    zh = load(source / "wager.zh.json")
    require(zh["fork"] == c["fork"] and zh["id"] == c["id"], "wrong case translation")
    labels = load(source / "captions.json")
    letters = load(source / "letters.zh.json")
    blocks = {label: load(root / "replays" / f"{label}.json") for label in LABELS}
    reference = {label: validate_block(c, block, label) for label, block in blocks.items()}
    utterances = set()
    for block in blocks.values():
        for events in [block["open"]] + [path["tail"] for path in block["tails"].values()]:
            for day in events:
                utterances.update(e["say"] for e in day)
    require(utterances == set(letters), "translation keys must match distinct public letters")
    require(all(isinstance(x, str) and x for x in letters.values()), "empty translation")
    notes = {
        "story": labels["en"],
        "zh": {"case": zh, "letters": letters, "story": labels["zh"]},
        "wager": {
            "boats": boats(source / "manifest.csv"),
            "runs": [x for r in reference.values() for x in summary(r)],
        },
        "forks": {"labels": list(LABELS), "byRun": blocks},
    }
    meta = """<meta name="description" content="Six AI neighbors, one weather log, 21 timelines. Pick the first reader and see who misses the news. Play offline with no API key.">
<meta property="og:title" content="zhibirdtown · Who gets the first copy?">
<meta property="og:description" content="Change one inbox and replay a week in a town of six AI residents.">
<meta property="og:image" content="https://zhibird.github.io/zhibirdtown/docs/harbor.png">
<meta property="og:image:alt" content="Six residents and their postboxes around the harbor at Port Rowan.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://zhibird.github.io/zhibirdtown/lab.html">"""
    return build_html(reference["17"], notes).replace("<head>", "<head>" + meta, 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument(
        "--check",
        action="store_true",
        help="Verify the HTML and CSV against recorded decisions.",
    )
    modes.add_argument("--csv", action="store_true", help="Print all per-day outcomes as CSV.")
    modes.add_argument(
        "--extract",
        nargs=2,
        metavar=("RUN", "FIRST"),
        help="Write a complete single paired replay to stdout instead.",
    )
    opts = parser.parse_args()
    if opts.extract:
        key, aid = opts.extract
        if key not in LABELS or aid not in tuple(IDS):
            parser.error("unknown replicate or first reader")
        r = expand(
            load(ROOT / "scenarios" / "wager.json"), load(ROOT / "replays" / f"{key}.json"), aid
        )
        print(json.dumps(r, ensure_ascii=False, indent=2))
        return
    table = outcomes()
    if opts.csv:
        print(table, end="")
        return
    page = gallery()
    dest = ROOT / "lab.html"
    csv_dest = ROOT / "replays" / "outcomes.csv"
    if opts.check:
        require(
            table == csv_dest.read_text(encoding="utf-8"),
            "outcomes.csv is stale, run python -m claimtown.gallery",
        )
        require(
            page == dest.read_text(encoding="utf-8"),
            "lab.html is stale, run python -m claimtown.gallery",
        )
        print("OK: 18 pairs, 3 shared open worlds, 147 day records and all translations.")
    else:
        dest.write_text(page, encoding="utf-8")
        csv_dest.write_text(table, encoding="utf-8")
        print("Wrote lab.html and replays/outcomes.csv")


if __name__ == "__main__":
    main()
