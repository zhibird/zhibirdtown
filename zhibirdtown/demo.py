"""Build the self-contained developer demo, or inspect one recorded decision."""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter

from claimtown.protocol import digest, load, require

from .harbor import CAST, IDS, ITEMS, VERSION, settle, start, visible
from .live_page import ENCORE, FORKS, GAME, MAX_TURNS, NOTE, ROOT, recording, view

TAKES = ROOT / "stories" / "takes.json"
PLAYLIST = GAME / "playlist.json"
OUTPUT = ROOT / "demo.html"

# New continuations only ever extend the no-visitor recording. Neither a local
# save directory nor a browser form is a data source for the published demo.
FOLLOW = {"morning": "gpt-6.1-terra", "local": "Qwen3.5-9B-4bit"}
KEYS = {"parent", "fork", "n", "engine", "model", "digest", "input", "output", "requests"}
NAMES = {
    "first": ["没人插话", "On their own"],
    "note": ["第一张纸条", "One note"],
    "lamp": ["装上灯泡", "Fit the bulb"],
    "movie": ["第二张纸条", "One more note"],
    "morning": ["无人插话 · API 续局", "On their own · API continuation"],
    "local": ["本机续局", "On the Mac"],
}
NOTES = {
    NOTE[
        "text"
    ]: "Ada, Rue fixed the projector and the tea shop has a spare bulb. Could you ask Kit if he wants to watch the reel somewhere private?",
    ENCORE[
        "text"
    ]: "Ada, Kit wanted to watch the film with just you. Now you have the projector and bulb. Could you play a little while the two of you are alone?",
}


def model_name(key, length):
    if key in FOLLOW:
        return f"gpt-6.3-astra (1–90) / {FOLLOW[key]} (91–{length})"
    return "gpt-6.3-astra"


def prefix_label(key, n):
    """Credit the model(s) that produced just the requested part of a recording."""
    return model_name(key if n > FORKS["first"][2] else "first", n)


def check_take(key, meta, run):
    """Check the manifest and the entire restored session, including the shared opening."""
    require(set(meta) == KEYS, "unknown metadata")
    require(key in NAMES and meta["engine"] in ("OpenAI API", "MLX"), "unknown recording")
    require(set(run) == {"version", "scenario", "model", "turns"}, "unexpected fields")
    require(run["version"] == VERSION and run["scenario"] == "harbor", "different town")
    length = len(run["turns"])
    if key in FORKS:
        parent, at, n = FORKS[key]
        require(length == n, "wrong run length")
    else:
        parent, at = "first", FORKS["first"][2]
        require(at < length <= MAX_TURNS, "continuation out of range")
    model = FOLLOW.get(key, "gpt-6.3-astra")
    require(meta["engine"] == ("MLX" if key == "local" else "OpenAI API"), "wrong engine")
    require(run["model"] == model_name(key, length) and meta["model"] == model, "wrong model")
    require((parent, at, length) == (meta["parent"], meta["fork"], meta["n"]), "wrong fork")
    require(
        all(type(meta[k]) is int and meta[k] > 0 for k in ("input", "output", "requests")),
        "missing usage",
    )
    require(meta["requests"] >= (length - at) * len(IDS), "missing requests")
    if parent:
        require(run["turns"][:at] == recording(parent, at)["turns"], "different opening")
    for n, line in enumerate(run["turns"]):
        require(set(line) == {"tick", "choices", "events", "visitor"}, "unknown turn data")
        require(type(line["tick"]) is int and line["tick"] == n, "missing turn")
        expected = NOTE if key in ("note", "lamp", "movie") and n == 18 else None
        if key == "movie" and n == 63:
            expected = ENCORE
        require(line["visitor"] == expected, "unexpected visitor")
    require(digest(run) == meta["digest"], "recording has changed")
    return frame_list(run)


def prepare(key, manifest):
    require(key in manifest and key in NAMES, "unknown run")
    if key in FORKS:
        r = recording(key)
    else:
        r = recording("first")
        r["turns"].extend(load(ROOT / "stories" / f"{key}.json"))
        r["model"] = model_name(key, len(r["turns"]))
    return r, check_take(key, manifest[key], r)


def load_run(key):
    return prepare(key, load(TAKES))[0]


def playback(turns, scenario):
    """Project settled turns for display only. A live fork always uses session.replay."""
    before = start(scenario)
    for turn in turns:
        after, events = settle(before, turn["choices"], turn["visitor"])
        require(turn["events"] == events, "changed world event")
        yield before, turn, after
        # Already recorded choices do not read the model's memory. Stop copying
        # append-only logs into every new frame. Mail, bags, ties and all other
        # state persist. Tests compare every frame against a full live replay.
        for person in after["people"].values():
            person["history"].clear()
            person["journal"].clear()
            person.pop("heard", None)
        before = after


def frame_list(r):
    scenes = [view(start(r["scenario"]), None)]
    scenes.extend(view(world, turn) for _, turn, world in playback(r["turns"], r["scenario"]))
    return scenes


def source_at(key, turn, takes):
    while turn <= takes[key]["fork"] and takes[key]["parent"]:
        key = takes[key]["parent"]
    return key


def inspect(key, n, who):
    """Read the mailbox just before a decision, then report what happened."""
    takes = load(TAKES)
    r, _ = prepare(key, takes)
    require(1 <= n <= len(r["turns"]) and who in tuple(IDS), "invalid turn or resident")
    source = source_at(key, n, takes)
    for before, line, after in playback(r["turns"], r["scenario"]):
        if after["tick"] == n:
            return describe(key, n, who, source, takes, before, line, after)
    raise ValueError("missing turn")


def describe(key, n, who, source, takes, before, line, after):
    incoming = visible(before, who, line["visitor"])
    events = line["events"]
    a = after["people"][who]
    return {
        "run": key,
        "turn": n,
        "source": source,
        "model": takes[source]["model"],
        "resident": who,
        "name": CAST[who][:2],
        "before": {
            k: incoming[k]
            for k in ("where", "with_me", "carrying", "here_on_ground", "inbox", "energy")
        },
        "choice": line["choices"][who],
        "event": events[IDS.index(who)],
        "after": {k: a[k] for k in ("site", "bag", "energy")},
        "screenings": [s for s in after["shows"] if s["tick"] == n - 1],
    }


def summary(r, at, scenes):
    decisions = [p for h in r["turns"][at:] for p in h["choices"].values()]
    channel = Counter("mail" if p["to"] in tuple(IDS) else p["to"] for p in decisions)
    missed = sum(
        not e["heard"] and line["choices"][e["who"]]["to"] == "here"
        for line in r["turns"][at:]
        for e in line["events"]
    )
    return {
        "calls": len(decisions),
        "mail": channel["mail"],
        "spoken": channel["here"],
        "missed": missed,
        "board": channel["town"],
        "quiet": channel["-"],
        "visitors": sum(h["visitor"] is not None for h in r["turns"]),
        "shows": sum(len(scene["show"]) for scene in scenes),
    }


def check_playlist(clips, runs):
    seen = set()
    for c in clips:
        require(
            set(c) == {"slug", "run", "name", "blurb", "pair", "beats"}, "unexpected clip field"
        )
        slug = c["slug"]
        require(
            re.fullmatch(r"[a-z][a-z-]*", slug) and slug not in seen and slug != "custom",
            "duplicate scene",
        )
        seen.add(slug)
        require(c["run"] in runs and 1 < len(c["beats"]) <= 20, "bad clip")
        require(len(c["pair"]) == 2 and all(i in IDS for i in c["pair"]), "bad portraits")
        require(
            all(
                len(c[k]) == 2 and all(isinstance(x, str) and x.strip() for x in c[k])
                for k in ("name", "blurb")
            ),
            "missing caption",
        )
        turns = runs[c["run"]]["turns"]
        last = 0
        for n, actor in c["beats"]:
            require(
                1 <= n <= len(turns) and n >= last and actor in tuple(IDS + "v"),
                "missing scene",
            )
            if actor == "v":
                require(turns[n - 1]["visitor"] is not None, "no letter here")
            last = n
    require(set(runs) == {s["run"] for s in clips}, "every recording needs a scene")


def data():
    takes = load(TAKES)
    require(set(FORKS) <= set(takes) <= set(NAMES), "unexpected editions")
    runs = {}
    clips = load(PLAYLIST)
    archive = {}
    for key, meta in takes.items():
        r, scenes = prepare(key, takes)
        runs[key] = r
        at = meta["fork"]
        archive[key] = {
            **meta,
            "name": NAMES[key],
            "summary": summary(r, at, scenes),
            "frames": scenes[at + 1 :] if at else scenes,
        }
    check_playlist(clips, runs)
    return {
        "version": VERSION,
        "limit": MAX_TURNS,
        "pack": {
            "reader": (ROOT / "examples/replay_report.py").read_text(encoding="utf8"),
            "license": (ROOT / "LICENSE").read_text(encoding="utf8"),
            "readme": (ROOT / "docs/recordings.txt").read_text(encoding="utf8"),
        },
        "cast": {i: CAST[i][:6] for i in IDS},
        "items": ITEMS,
        "notes": NOTES,
        "takes": archive,
        "clips": clips,
    }


def build(check=False):
    bundle = data()
    raw = json.dumps(bundle, ensure_ascii=False, separators=(",", ":"))
    raw = raw.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")
    text = (GAME / "demo.in").read_text(encoding="utf8")
    for block, path in {
        "ART": ROOT / "web" / "island.js",
        "SCENE": GAME / "scene.js",
        "FILM": GAME / "reel.js",
        "CUTS": GAME / "cuts.js",
        "PORTRAIT": GAME / "portrait.js",
        "EDIT": GAME / "editor.js",
        "PLAYER": GAME / "demo.js",
        "STYLE": GAME / "demo.css",
        "EDITCSS": GAME / "editor.css",
        "DAYS": GAME / "days.js",
        "DAYCSS": GAME / "days.css",
        "PACK": GAME / "pack.js",
        "GUESS": GAME / "guess.js",
        "GUESSCSS": GAME / "guess.css",
    }.items():
        require(text.count("@@" + block + "@@") == 1, "missing template slot")
        text = text.replace("@@" + block + "@@", path.read_text(encoding="utf8"))
    require(text.count("@@DATA@@") == 1, "missing data slot")
    text = text.replace("@@DATA@@", raw)
    if check:
        require(OUTPUT.read_text(encoding="utf8") == text, "demo.html is out of date")
    else:
        OUTPUT.write_text(text, encoding="utf8")
    print(
        f"{len(bundle['clips'])} scenes. {len(bundle['takes'])} recordings. {len(text.encode())} bytes."
    )


def rows(bundle):
    """Yield each new turn exactly once in the same format as the player."""
    for name, m in bundle["takes"].items():
        for f in m["frames"] if m["fork"] else m["frames"][1:]:
            yield {
                "version": VERSION,
                "run": name,
                "parent": m["parent"],
                "fork": m["fork"],
                "turn": f["tick"] + 1,
                "tick": f["tick"],
                "day": f["day"],
                "time": f["time"],
                "model": m["model"],
                "visitor": f["visitor"],
                "choices": f["choices"],
                "events": f["events"],
            }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    group = p.add_mutually_exclusive_group()
    group.add_argument("--check", action="store_true")
    group.add_argument("--list", action="store_true")
    group.add_argument("--jsonl", action="store_true", help="Write one row per new turn.")
    group.add_argument(
        "--save",
        choices=tuple(load(TAKES)),
        help="Print the complete session, including any shared opening.",
    )
    group.add_argument("--turn", nargs=3, metavar=("RUN", "NUMBER", "RESIDENT"))
    opts = p.parse_args()
    if opts.turn:
        k, n, i = opts.turn
        print(json.dumps(inspect(k, int(n), i), ensure_ascii=False, indent=2))
    elif opts.save:
        print(json.dumps(load_run(opts.save), ensure_ascii=False, indent=2))
    elif opts.jsonl:
        for row in rows(data()):
            print(json.dumps(row, ensure_ascii=False, separators=(",", ":")))
    elif opts.list:
        for k, v in load(TAKES).items():
            print(k, v["model"], f"turns {v['fork'] + 1} to {v['n']}")
    else:
        build(opts.check)


if __name__ == "__main__":
    main()
