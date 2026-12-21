"""Read an existing route or explicitly request a new run of the public ferry case."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from claimtown.protocol import digest, dump, load, require

from .compiler import one_view
from .story import (
    BOOK,
    CASE,
    CAST,
    IDS,
    MOVES,
    REVISION,
    SHIFTS,
    endings,
    perception,
    start,
    step,
    view_key,
)


def play(route, *, book=None, provider=None, checkpoints=None):
    require(
        len(route) == 3 and all(k in MOVES for k in route), "expected three visits a–f or A–F"
    )
    require((book is None) != (provider is None), "select either a book or a provider")
    if book is not None:
        require(book["case"] == digest(CASE) and book["format"] == REVISION, "wrong edition")
        table = {key: book["actions"][i] for i, key in enumerate(book["keys"])}
    else:
        require(checkpoints is not None, "a checkpoint folder is required")
        checkpoints.mkdir(parents=True, exist_ok=True)
    events = []
    history = start()
    for n, shift in enumerate(SHIFTS):
        move = route[n] if n < 3 else ""
        chosen, keys = {}, {}
        for actor in IDS:
            local = perception(history, actor, move, n)
            key = view_key(local)
            keys[actor] = key
            if book is not None:
                require(key in table, "missing recorded policy for this observation")
                decision = table[key]
            else:
                decision = one_view(provider, key, local, checkpoints)["action"]
            chosen[actor] = decision
        events.append(dict(day=shift, visit=move, views=keys, actions=chosen))
        if n < 3:
            history = step(history, move, n, chosen)
    result = endings(history, events[-1]["actions"])
    if book is not None:
        require(result == book["results"][route], "summary and chronology disagree")
    return dict(format=REVISION, case=digest(CASE), route=route, days=events, result=result)


def readout(record, zh=False):
    for n, row in enumerate(record["days"]):
        day = ["周三", "周四", "周五", "周六"][n] if zh else row["day"]
        print(f"\n{day}  {row['visit'] or '—'}")
        for actor, a in row["actions"].items():
            entry = a["zh"] if zh else a["say"]
            print(f"{CAST[actor]['name']:>5}  {a['job']:<5}  {a['to']}  {a['vote']}  {entry}")
    print(json.dumps(record["result"], ensure_ascii=False))


def fresh(opts):
    # Charging is opt-in. Keys are never accepted as command-line arguments.
    from claimtown.providers import OpenAI

    dest = opts.out
    require(
        opts.allow_upload and 0 < opts.budget <= 5,
        "requires --allow-upload and --budget up to $5",
    )
    require(dest.suffix == ".json" and not dest.exists(), "use a new .json output file")
    scratch = dest.with_suffix(".partial")
    marker = scratch / "receipt.json"
    if scratch.exists() and not (opts.resume and marker.is_file()):
        raise ValueError("use --resume for an existing partial run")
    tag = digest([REVISION, opts.route, digest(CASE), opts.model])
    client = OpenAI(opts.model, opts.budget)
    if marker.exists():
        partial = load(marker)
        require(partial["tag"] == tag, "different case, route or model")
        client.restore(partial["usage"])
    original = client.complete

    def guarded(messages, seed):
        try:
            return original(messages, seed)
        finally:
            dump(marker, {"tag": tag, "usage": client.usage()})

    client.complete = guarded
    run = play(opts.route, provider=client, checkpoints=scratch)
    run.update(model=opts.model, usage=client.usage())
    dump(dest, run)
    print(dest, client.usage())


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python -m zhibirdtown", description=__doc__)
    tasks = ap.add_subparsers(dest="command", required=True)
    show = tasks.add_parser("show", help="Inspect a local, verified history.")
    show.add_argument("route")
    show.add_argument("--json", action="store_true")
    show.add_argument("--zh", action="store_true")
    paid = tasks.add_parser("new", help="Request a new single route through the OpenAI API.")
    paid.add_argument("route")
    paid.add_argument("--model", choices=["gpt-6.3-astra"], default="gpt-6.3-astra")
    paid.add_argument("--out", type=Path, required=True)
    paid.add_argument("--budget", type=float, required=True)
    paid.add_argument("--allow-upload", action="store_true")
    paid.add_argument("--resume", action="store_true")
    opts = ap.parse_args(argv)
    try:
        if opts.command == "new":
            fresh(opts)
            return 0
        r = play(opts.route, book=load(BOOK))
        if opts.json:
            print(json.dumps(r, indent=2, ensure_ascii=False))
        else:
            readout(r, opts.zh)
    except (ValueError, RuntimeError) as e:
        ap.error(str(e))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
