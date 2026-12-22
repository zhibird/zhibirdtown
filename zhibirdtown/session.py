"""A real-time session and an offline verifier. Existing turns are never resampled."""

from __future__ import annotations

import json
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claimtown.protocol import digest, dump, load, require

from .harbor import IDS, VERSION, clean, clock, messages, settle, start, validate


def note(person, text):
    require(person in tuple(IDS), "Choose a resident")
    return {"to": person, "text": clean(text, 120)}


def restore_turn(state, line):
    """Rebuild one saved turn, preserving all memory for the next live decision.

    The model already chose its action. Settlement needs the current mailbox
    and world, but only appends to these three logs. Copying their old entries
    recursively at every step dominates loading a long save. Reattach the
    immutable entries after checking the turn. New live moves still use settle.
    """
    logs = ("history", "journal", "heard")
    people = {
        i: {k: [] if k in logs else v for k, v in person.items()}
        for i, person in state["people"].items()
    }
    require(line["tick"] == state["tick"], "missing turn")
    after, events = settle({**state, "people": people}, line["choices"], line["visitor"])
    require(line["events"] == events, "wrong effect")
    for i, person in state["people"].items():
        result = after["people"][i]
        for k in logs:
            if k in person:
                result[k] = person[k] + result[k]
    return after


def replay(record):
    require(
        record["version"] == VERSION and isinstance(record["turns"], list),
        "incompatible edition",
    )
    s = start(record["scenario"])
    for h in record["turns"]:
        visitor = h["visitor"]
        if visitor is not None:
            require(note(visitor["to"], visitor["text"]) == visitor, "unexpected visitor")
        s = restore_turn(s, h)
    return s


class Session:
    def __init__(self, provider, path, scenario="harbor", workers=6):
        self.path = Path(path)
        self.provider = provider
        self.workers = workers
        self.gate = threading.Lock()
        require(1 <= workers <= 6, "one to six workers")
        self.record = (
            load(self.path)
            if self.path.exists()
            else dict(version=VERSION, scenario=scenario, model=provider.name, turns=[])
        )
        require(
            self.record["scenario"] == scenario and self.record["model"] == provider.name,
            "different settings",
        )
        self.world = replay(self.record)

    def step(self, visitor=None):
        if visitor:
            visitor = note(visitor["to"], visitor["text"])
        if not self.gate.acquire(blocking=False):
            raise RuntimeError("turn already running")
        try:
            s = self.world
            partial = self.path.with_suffix(".partial")
            partial.mkdir(parents=True, exist_ok=True)

            def request(i):
                prompt = messages(s, i, visitor)
                identity = digest([VERSION, self.provider.name, prompt])
                p = partial / f"{s['tick']}-{i}-{identity[:16]}.json"
                if p.exists():
                    old = load(p)
                    require(old["tag"] == identity, "wrong checkpoint")
                    return validate(s, i, old["choice"], visitor)
                repair = ""
                for attempt in range(3):
                    raw = self.provider.complete(
                        messages(s, i, visitor, repair), int(identity[:8], 16)
                    )
                    try:
                        proposal = validate(s, i, raw, visitor)
                    except (ValueError, TypeError) as ex:
                        if attempt == 2:
                            raise ValueError("Malformed action for " + i) from ex
                        repair = "Return only the specified JSON."
                        if type(ex) is ValueError:
                            repair += " " + str(ex)[:80]
                        continue
                    dump(p, dict(tag=identity, choice=proposal))
                    return proposal
                raise RuntimeError("no choice")

            with ThreadPoolExecutor(max_workers=self.workers) as pool:
                choices = dict(zip(IDS, pool.map(request, IDS)))  # noqa: B905 - Python 3.9
            nxt, effects = settle(s, choices, visitor)
            line = dict(tick=s["tick"], choices=choices, events=effects, visitor=visitor)
            full = {**self.record, "turns": [*self.record["turns"], line]}
            dump(self.path, full)
            self.world = nxt
            self.record = full
            return line
        finally:
            self.gate.release()


def pack(record):
    replay(record)
    return json.dumps(record, ensure_ascii=False, separators=(",", ":"))


def play(session, rounds):
    for _ in range(rounds):
        h = session.step()
        d, t, _ = clock(h["tick"])
        print(
            f"Day {d + 1} {t} | turn {h['tick'] + 1} | screenings {len(session.world['shows'])}",
            flush=True,
        )
