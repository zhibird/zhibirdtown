"""Turn a session into a self-contained player. No requests in a recording."""

from __future__ import annotations

import json
from pathlib import Path

from claimtown.protocol import load, require

from .harbor import CAST, IDS, ITEMS, SEEDS, VERSION, clock, settle, start

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "game"
ARCHIVE = ROOT / "stories" / "afterhours.json"
MAX_TURNS = 800
# Only the two fictional visitor cues from the examples may appear in a public build.
NOTE = {
    "to": "c",
    "text": "艾达，露的放映机修好了，茶馆里有备用灯泡。你要不要先问问基特，找个地方让他私下看看那卷胶片？",
}
ENCORE = {
    "to": "c",
    "text": "艾达，基特上次说只想和你两个人看。放映机和灯泡都送到档案馆了。现在正好就你们俩，方便一起看一小段吗？",
}
FORKS = {
    "first": (None, 0, 90),
    "note": ("first", 18, 90),
    "lamp": ("note", 29, 90),
    "movie": ("note", 63, 71),
}


def recording(cut, after=None, source=None):
    require(cut in FORKS, "unknown scene")
    source = source or load(ARCHIVE)
    parent, offset, n = FORKS[cut]
    if parent is None:
        record = source["first"]
    else:
        prefix = recording(parent, offset, source)
        record = {**prefix, "turns": prefix["turns"] + source["extras"][cut]}
    require(len(record["turns"]) == n, "wrong number of turns")
    after = n if after is None else after
    require(0 <= after <= n, "unknown time")
    return {**record, "turns": record["turns"][:after]}


def view(world, line):
    n = world["tick"] - 1 if line is not None else 0
    d, t, m = clock(n)
    people = {
        i: {k: p[k] for k in ("site", "bag", "energy", "ties")}
        for i, p in world["people"].items()
    }
    return dict(
        tick=n,
        day=d + 1,
        time=t,
        night=m >= 1140,
        people=people,
        ground=world["ground"],
        fitted=world["fitted"],
        choices=line["choices"] if line else {},
        events=line["events"] if line else [],
        visitor=line["visitor"] if line else None,
        show=[x for x in world["shows"] if x["tick"] == n],
    )


def frames(record, *, public=False, example="first"):
    require(record["version"] == VERSION, "wrong version")
    game = start(record["scenario"])
    out = [view(game, None)]
    for line in record["turns"]:
        require(line["tick"] == game["tick"], "skipped turn")
        if public:
            expected = NOTE if example != "first" and line["tick"] == 18 else None
            if example == "movie" and line["tick"] == 63:
                expected = ENCORE
            require(line["visitor"] == expected, "private session")
        game, ev = settle(game, line["choices"], line["visitor"])
        require(line["events"] == ev, "invalid mail or inventory")
        out.append(view(game, line))
    return out


def versions(record, extras):
    require(
        len(record["turns"]) == 90 and set(extras) == {"note", "lamp", "movie"},
        "unexpected cut",
    )
    require(
        record["model"] == "gpt-6.3-astra" and record["scenario"] == "harbor",
        "unexpected world",
    )
    records = {}
    for key in extras:
        _, at, _ = FORKS[key]
        source = recording(key, source={"first": record, "extras": extras})
        records[key] = {"fork": at, "tail": frames(source, public=True, example=key)[at + 1 :]}
    return records


def render(record, *, online=None, public=False, extras=None):
    require(not (public and online), "static page only")
    require(not extras or public, "extra recordings are reserved for the public edition")
    data = dict(
        premiere=public,
        cuts=versions(record, extras) if extras else None,
        cast={i: CAST[i][:6] for i in IDS},
        items=ITEMS,
        model=record["model"],
        scenario=record["scenario"],
        intro=SEEDS[record["scenario"]],
        frames=frames(record, public=public),
        api=online,
    )
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    raw = raw.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")
    shell = (GAME / "live.in").read_text(encoding="utf-8")
    blocks = {
        "ART": ROOT / "web" / "island.js",
        "SCENE": GAME / "scene.js",
        "FILM": GAME / "reel.js",
        "STYLE": GAME / "live.css",
        "PLAY": GAME / "live.js",
    }
    for key, path in blocks.items():
        shell = shell.replace("@@" + key + "@@", path.read_text(encoding="utf-8"))
    shell = shell.replace("@@CONNECT@@", "'self'" if online else "'none'")
    return shell.replace("@@DATA@@", raw)


def build(check=False):
    source = load(ARCHIVE)
    record = source["first"]
    out = ROOT / "live.html"
    text = render(record, public=True, extras=source["extras"])
    if check:
        require(text == out.read_text(encoding="utf-8"), "live.html is stale")
    else:
        out.write_text(text, encoding="utf-8")
    distinct = len(record["turns"]) + sum(len(tail) for tail in source["extras"].values())
    print(
        f"Replay checked: {distinct} distinct turns, {len(IDS) * distinct} resident decisions."
    )


if __name__ == "__main__":
    import argparse

    p = argparse.ArgumentParser()
    p.add_argument("--check", action="store_true")
    build(p.parse_args().check)
