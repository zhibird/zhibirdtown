"""A file-first CLI. Only an explicit run can contact a provider."""

from __future__ import annotations

import argparse
import json
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path

from .protocol import audit, check_case, digest, dump, load

ROOT = Path(__file__).resolve().parent.parent


@contextmanager
def isolated():
    # TinyTroupe writes logs and reads a config.ini from the current directory.
    here = os.getcwd()
    try:
        with tempfile.TemporaryDirectory(prefix="claimtown-") as tmp:
            os.chdir(tmp)
            try:
                yield
            finally:
                os.chdir(here)
    finally:
        os.chdir(here)


def main(argv=None):
    p = argparse.ArgumentParser(prog="python -m claimtown")
    commands = p.add_subparsers(dest="command", required=True)
    gen = commands.add_parser("run", help="Run a paired simulation on TinyTroupe.")
    gen.add_argument("case", type=Path)
    gen.add_argument("--out", type=Path, required=True)
    gen.add_argument("--seed", type=int, default=17)
    gen.add_argument(
        "--first",
        choices=list("abcdef"),
        help="Overwrite the single recipient in the quiet branch.",
    )
    group = gen.add_mutually_exclusive_group(required=True)
    group.add_argument(
        "--mlx", type=Path, help="Local MLX weights directory with a Qwen3.5 tokenizer."
    )
    group.add_argument("--openai", choices=["gpt-6.2-sol", "gpt-6.3-astra", "gpt-6.1-terra"])
    gen.add_argument(
        "--budget",
        type=float,
        help="Estimated USD spend guard for explicit OpenAI runs.",
    )
    gen.add_argument(
        "--allow-upload",
        action="store_true",
        help="Send the case and simulated letters to OpenAI.",
    )
    gen.add_argument(
        "--reference", type=Path, help="Reuse a matching replay's pre-fork days and open branch"
    )
    gen.add_argument("--resume", action="store_true")
    check = commands.add_parser(
        "verify", help="Check provenance and delayed delivery. No third-party packages."
    )
    check.add_argument("replay", type=Path)
    check.add_argument("--case", type=Path)
    build = commands.add_parser("build", help="Create an offline, self-contained HTML replay.")
    build.add_argument("replay", type=Path)
    build.add_argument("--out", type=Path, required=True)
    build.add_argument("--notes", type=Path, help="Optional scenario notes in JSON.")
    opts = p.parse_args(argv)
    if opts.command == "verify":
        raw = load(opts.replay)
        trace = audit(raw)
        if opts.case and digest(load(opts.case)) != raw["caseHash"]:
            p.error("case file and replay differ")
        for side, days in trace.items():
            print(
                side,
                "reach",
                [len(d["reach"]) for d in days],
                "final",
                days[-1]["votes"],
            )
        print("Valid trace:", digest(raw))
        return 0
    if opts.command == "build":
        replay = load(opts.replay)
        audit(replay)
        from .viewer import build_html

        if opts.out.suffix.lower() != ".html":
            p.error("please choose a .html output")
        opts.out.parent.mkdir(parents=True, exist_ok=True)
        opts.out.write_text(
            build_html(replay, load(opts.notes) if opts.notes else None),
            encoding="utf-8",
        )
        print(opts.out)
        return 0
    c = check_case(load(opts.case))
    if opts.first:
        c["fork"]["first"] = opts.first
    out = opts.out.resolve()
    if out.suffix != ".json" or out.exists():
        p.error("use a new .json filename for --out")
    checkpoint = out.with_suffix(".partial.json")
    if checkpoint.exists() and not opts.resume:
        p.error("checkpoint exists. Pass --resume or change --out")
    if opts.openai and not (opts.allow_upload and opts.budget and 0 < opts.budget <= 20):
        p.error("hosted inference requires --allow-upload and a positive --budget up to 20 USD")
    if opts.mlx and opts.allow_upload:
        p.error("remove --allow-upload for local inference")
    modelpath = opts.mlx.resolve() if opts.mlx else None
    reference = load(opts.reference) if opts.reference else None
    from .providers import LocalMLX, OpenAI

    with isolated():
        from .world import simulate

        provider = LocalMLX(modelpath) if modelpath else OpenAI(opts.openai, opts.budget)
        replay = simulate(
            c,
            provider,
            seed=opts.seed,
            checkpoint=checkpoint,
            reference=reference,
            progress=lambda x: print(x, flush=True),
        )
    dump(out, replay)
    print(out, json.dumps(replay["meta"], ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
