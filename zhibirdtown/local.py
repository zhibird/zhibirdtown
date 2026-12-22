"""Continue a published recording with a model on an Apple silicon Mac.

Only local weights are accepted. Loading the optional MLX dependencies is
deferred until the first new turn. No key or online fallback is used.
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claimtown.protocol import digest, dump, load, require

from .demo import TAKES, load_run
from .harbor import CAST, IDS, VERSION, messages, settle, validate
from .session import note, play, replay

LIMIT = 270
RETRIES = 12
PROTOCOL = "harbor-mlx/1"


def syntax(world, i, visitor=None):
    channels = [*IDS.replace(i, ""), "here"]
    if world["scenario"] != "quiet" or world["tick"] >= 18:
        channels.append("town")
    if visitor and visitor["to"] == i:
        channels.append("visitor")
    channels.append("-")
    legal = (
        "eat|rest"
        if world["people"][i]["energy"] == 0
        else "do|eat|rest|take|put|give|fit|show"
    )
    return (
        "\n只输出一个 JSON。site 只能是 a|b|c|d|e|f。job 可选 "
        + legal
        + "。一般动作（包括走动）用 do。to 可选 "
        + "|".join(channels)
        + "。to 为 - 代表沉默，say 和 en 均写空串。其他情况中英文各写一句。delta 为 0 时 bond 写 -。不要代码块。"
    )


def canonical(raw):
    """Normalize codes and discard fields unused by the selected action."""
    s = raw.strip()
    if s.startswith("\x60\x60\x60") and s.endswith("\x60\x60\x60"):
        s = s[3:-3].strip()
        if s.startswith("json"):
            s = s[4:].strip()
    obj = json.loads(s)
    require(isinstance(obj, dict), "expected one object")
    if obj.get("job") in ("travel", "walk", "work", "play"):
        obj["job"] = "do"
    if str(obj.get("delta")) in ("0", "1", "-1", "+1"):
        obj["delta"] = int(obj["delta"])
    for k in ("bond", "item", "target", "to"):
        if k in obj and obj[k] in ("", "none", None):
            obj[k] = "-"
    for k in ("say", "en"):
        if k in obj and obj[k] is None:
            obj[k] = ""
    for k in ("site", "target", "bond", "to"):
        if not isinstance(obj.get(k), str):
            continue
        x = obj[k].strip().lower()
        names = {
            word.lower(): a
            for a, person in CAST.items()
            for word in (person[4:6] if k == "site" else person[:2])
        }
        obj[k] = names.get(x, x)
    if obj.get("to") == "-" and "say" in obj and "en" in obj:
        obj["say"] = obj["en"] = ""
    if obj.get("delta") == 0 and "bond" in obj:
        obj["bond"] = "-"
    if obj.get("job") in ("do", "rest", "eat", "show", "fit") and "item" in obj:
        obj["item"] = "-"
    if obj.get("job") != "give" and "target" in obj:
        obj["target"] = "-"
    return obj


class Batch:
    """Cache only the static instructions for each resident, never their mailbox."""

    def __init__(self, folder):
        self.folder = Path(folder).expanduser().resolve(strict=True)
        require((self.folder / "config.json").is_file(), "Use an existing local MLX directory.")
        self.engine = None
        self.cache = {}

    def encode(self, i, p):
        llm = self.engine
        from mlx_lm.models.cache import make_prompt_cache

        text = llm.tok.apply_chat_template(
            p, tokenize=False, add_generation_prompt=True, enable_thinking=False
        )
        tokens = llm.tok.encode(text, add_special_tokens=False)
        header, sep, _ = text.partition("YOUR VIEW ")
        require(bool(sep), "Unexpected chat template")
        prefix = llm.tok.encode(header, add_special_tokens=False)[:-2]
        require(prefix and tokens[: len(prefix)] == prefix, "Incompatible tokenizer")
        if i not in self.cache or self.cache[i][0] != prefix:
            cache = make_prompt_cache(llm.model)
            llm.model(llm.mx.array([prefix]), cache=cache)
            llm.mx.eval([c.state for c in cache])
            self.cache[i] = prefix, cache
        return tokens[len(prefix) :], copy.deepcopy(self.cache[i][1])

    def generate(self, requests, seed, attempt):
        if self.engine is None:
            from claimtown.providers import LocalMLX

            try:
                self.engine = LocalMLX(self.folder)
            except ImportError as err:
                print("Install the MLX dependencies from requirements-town.txt first.")
                raise RuntimeError("MLX is unavailable.") from err
        from mlx_lm.generate import batch_generate
        from mlx_lm.sample_utils import make_sampler

        llm = self.engine
        encoded = [self.encode(i, p) for i, p in requests.items()]
        llm.mx.random.seed(seed)
        b = batch_generate(
            llm.model,
            llm.tok,
            [x[0] for x in encoded],
            prompt_caches=[x[1] for x in encoded],
            max_tokens=300,
            prefill_batch_size=6,
            prefill_step_size=1024,
            completion_batch_size=6,
            sampler=make_sampler(temp=0.72 if not attempt else 0.55, top_p=0.92, top_k=32),
        )
        return dict(zip(requests, b.texts, strict=True))


def starting_record(scene, after):
    if scene is None:
        require(after is None, "Use --after with --scene.")
        return dict(version=VERSION, scenario="harbor", model="MLX", turns=[])
    run = load_run(scene)
    n = len(run["turns"]) if after is None else after
    require(0 <= n <= len(run["turns"]), "This turn is outside the recording.")
    base = "gpt-6.3-astra" if scene == "local" and n <= 90 else run["model"]
    if scene == "local" and n > 90:
        base = f"gpt-6.3-astra (1–90) / Qwen3.5-9B-4bit (91–{n})"
    return {
        **run,
        "turns": run["turns"][:n],
        "model": f"{base} · through {n} → MLX" if n else "MLX",
    }


class LocalTown:
    """Six simultaneous observations, one batch and one atomic checkpoint."""

    def __init__(self, path, batch):
        self.path = Path(path)
        self.batch = batch
        self.record = load(self.path)
        self.world = replay(self.record)
        self.provider = self
        self.lock = threading.Lock()
        self.requests = 0
        self.pool = ThreadPoolExecutor(1)

    def close(self):
        self.pool.shutdown(wait=True)

    def stats(self):
        return dict(
            kind="mlx",
            requests=self.requests,
            stopped=self.world["tick"] >= LIMIT,
            usd=0,
            cap=0,
        )

    def step(self, visitor=None):
        if visitor is not None:
            visitor = note(visitor["to"], visitor["text"])
        if not self.lock.acquire(blocking=False):
            raise RuntimeError("A turn is already running.")
        try:
            return self.pool.submit(self._step, visitor).result()
        finally:
            self.lock.release()

    def _step(self, visitor):
        state = self.world
        n = state["tick"]
        require(n < LIMIT, "The save is full.")
        choices = {}
        errors = {}
        paths = {}
        keys = {}
        for i in IDS:
            keys[i] = digest([PROTOCOL, messages(state, i, visitor), syntax(state, i, visitor)])
            paths[i] = (
                self.path.with_suffix(".partial") / str(n) / (i + "-" + keys[i][:16] + ".json")
            )
            if paths[i].is_file():
                cache = load(paths[i])
                require(cache["key"] == keys[i], "Checkpoint changed.")
                choices[i] = validate(state, i, cache["choice"], visitor)
        for attempt in range(RETRIES):
            group = {}
            for i in IDS:
                if i in choices:
                    continue
                p = messages(state, i, visitor, errors.get(i, ""))
                p[1]["content"] += syntax(state, i, visitor)
                group[i] = p
            if not group:
                break
            answers = self.batch.generate(group, 1580001 + n * 100 + attempt, attempt)
            require(set(answers) == set(group), "Missing a model reply.")
            self.requests += len(answers)
            for i, raw in answers.items():
                try:
                    a = validate(state, i, canonical(raw), visitor)
                except (ValueError, TypeError, KeyError) as err:
                    tip = "Return only the specified JSON. Use one of do/eat/rest/give/put/take/fit/show in job. Site must be a single lowercase letter."
                    if type(err) is ValueError:
                        tip += " " + str(err)[:80]
                    errors[i] = tip
                    continue
                dump(paths[i], {"key": keys[i], "choice": a})
                choices[i] = a
        require(
            len(choices) == len(IDS), "Incomplete turn. Retry using the same save and note."
        )
        chosen = {i: choices[i] for i in IDS}
        after, events = settle(state, chosen, visitor)
        line = dict(tick=n, choices=chosen, events=events, visitor=visitor)
        record = {**self.record, "turns": [*self.record["turns"], line]}
        dump(self.path, record)
        self.record = record
        self.world = after
        return line


def main():
    import fcntl

    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--mlx", required=True, type=Path, help="Path to local MLX weights.")
    p.add_argument("--out", type=Path, default=Path("runs/mac.json"))
    origin = p.add_mutually_exclusive_group()
    origin.add_argument("--scene", choices=tuple(load(TAKES)))
    origin.add_argument("--resume", action="store_true")
    p.add_argument("--after", type=int)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--open", action="store_true")
    mode.add_argument("--turns", type=int)
    a = p.parse_args()
    if a.after is not None and not a.scene:
        p.error("--after requires a scene")
    if a.turns is not None and not 0 < a.turns <= LIMIT:
        p.error("Choose between 1 and 270 turns.")
    if a.out.suffix != ".json":
        p.error("Supply a .json filename.")
    os.umask(0o077)
    batch = Batch(a.mlx)
    parts = a.out.with_suffix(".partial")
    if not a.resume and (a.out.exists() or parts.exists()):
        p.error("Use --resume or choose a new save.")
    if a.resume and (not a.out.is_file() or not (parts / "mlx.json").is_file()):
        p.error("This save has no local marker.")
    if not a.resume:
        base = starting_record(a.scene, a.after)
        if len(base["turns"]) + (a.turns or 1) > LIMIT:
            p.error("Choose an earlier turn. A save holds up to 270 turns.")
    parts.mkdir(parents=True, exist_ok=True)
    with (parts / "run.lock").open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        marker = {
            "engine": PROTOCOL,
            "id": digest([str(batch.folder), load(batch.folder / "config.json")]),
        }
        if a.resume:
            require(load(parts / "mlx.json") == marker, "Use the same model for this save.")
        else:
            require(
                not a.out.exists() and not (parts / "mlx.json").exists(), "Save already exists."
            )
            dump(parts / "mlx.json", marker)
            dump(a.out, base)
        town = LocalTown(a.out, batch)
        try:
            if a.turns:
                require(
                    town.world["tick"] + a.turns <= LIMIT, "Choose fewer turns for this save."
                )
                play(town, a.turns)
            else:
                from .live import serve

                serve(town, True)
        finally:
            town.close()


if __name__ == "__main__":
    main()
