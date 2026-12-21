"""TinyTroupe integration. A day is a synchronous round with deferred delivery."""

from __future__ import annotations

import contextlib
import io
import json
import logging
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from importlib.metadata import version
from pathlib import Path

from .decision import PROMPT_REVISION, ask
from .protocol import (
    SIDES,
    audit,
    check_case,
    check_move,
    digest,
    dump,
    load,
    package,
    releases,
    require,
)

# The CLI runs this module inside an isolated temporary working directory.
with contextlib.redirect_stdout(io.StringIO()):
    from tinytroupe import config_manager

    config_manager.update_multiple(
        {
            "loglevel_console": "ERROR",
            "loglevel_file": "ERROR",
            "enable_memory_consolidation": False,
            "enable_continuous_contextual_semantic_memory_retrieval": False,
            "action_generator_enable_action_sampling": False,
            "parallel_agent_actions": False,
        }
    )
    from tinytroupe.agent import TinyPerson
    from tinytroupe.agent.action_generator import ActionGenerator
    from tinytroupe.environment import TinyWorld

logging.getLogger("tinytroupe").setLevel(logging.ERROR)
TinyPerson.communication_display = TinyWorld.communication_display = False


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


class PostOffice(TinyWorld):
    """Deliver mail before the next morning, independent of actor iteration order."""

    def __init__(self, cast):
        self.mail = []
        super().__init__(
            "ClaimTown",
            agents=cast,
            initial_datetime=datetime(2026, 1, 4, 9),
            interventions=[],
            broadcast_if_no_target=False,
        )

    def _handle_talk(self, source_agent, content, target):
        require(self.get_agent_by_name(target) is not None, "unknown target")
        self.mail.append((source_agent, content, target))

    def _step_in_parallel(self, timedelta_per_step=None):
        """Submit independent inbox decisions concurrently, commit in actor order.

        Do not swallow exceptions from failed service calls. Each worker owns one
        person's memory. Delivery remains at the next day boundary.
        """
        with ThreadPoolExecutor(max_workers=self.workers) as pool:
            tasks = [(p, pool.submit(p.act, return_actions=True)) for p in self.agents]
            decisions = {p.name: task.result() for p, task in tasks}
        for p in self.agents:
            self._handle_actions(p, p.pop_latest_actions())
        return decisions

    def begin(self, day, issued):
        self.skip(1, timedelta_per_step=timedelta(days=1))
        require(self.current_datetime.isoweekday() == day, "clock mismatch")
        for src, body, target in self.mail:
            super()._handle_talk(src, body, target)
        self.mail.clear()
        for p in self.agents:
            p.listen(compact({"issue": issued[p.name], "day": day}), source=self)


def mailbox(person, day):
    """Reconstruct the private information set from real TinyTroupe memories."""
    known, today, inbox, past = set(), [], [], []
    for event in person.episodic_memory.retrieve_all():
        content = event["content"]
        if event["type"] == "stimulus":
            now = datetime.fromisoformat(event["simulation_timestamp"]).isoweekday() == day
            for msg in content["stimuli"]:
                if msg["type"] != "CONVERSATION":
                    continue
                env = json.loads(msg["content"])
                if "issue" in env:
                    known.update(env["issue"])
                    if now:
                        today.extend(env["issue"])
                else:
                    known.add(env["card"])
                    if now:
                        inbox.append(
                            {
                                "from": msg["source"],
                                "card": env["card"],
                                "say": env["say"],
                            }
                        )
        elif event["type"] == "action" and content["action"]["type"] == "TALK":
            past.append(content["action"]["record"])
    return sorted(known), today, inbox, past


class LetterPolicy(ActionGenerator):
    """A bounded alternative to TinyTroupe's general-purpose action prompt."""

    def __init__(self, c, provider, seed, cache):
        super().__init__(
            enable_action_sampling=False,
            enable_quality_checks=False,
            enable_grounding_checks=False,
            enable_reasoning_step=False,
        )
        self.c, self.provider, self.seed, self.cache = c, provider, seed, cache
        self.reference = None
        self.snapshot = None
        self.side = "quiet"

    def generate_next_actions(self, agent, current_messages):
        day = agent.environment.current_datetime.isoweekday()
        aid = agent.name
        known, issued, inbox, past = mailbox(agent, day)
        require(len(past) == day - 1, "own action history missing")
        header = {
            "day": day,
            "id": aid,
            "issued": issued,
            "inbox": inbox,
            "known": known,
        }
        sig = digest([self.cache["signature"], header, past[-2:]])
        # Recreate shared episodes in the second world's own memories.
        key = f"{self.side if day >= self.c['fork']['day'] else 'both'}:{day}:{aid}"
        if self.reference and (self.side == "open" or day < self.c["fork"]["day"]):
            previous = self.reference["paths"]["open"][day - 1]
            event = next(item for item in previous if item["id"] == aid)
            if key not in self.cache["events"]:
                self.cache["events"][key] = {"sig": sig, "event": event}
            require(self.cache["events"][key]["event"] == event, "reference turn changed")
        if key in self.cache["events"]:
            entry = self.cache["events"][key]
            require(entry["sig"] == sig, f"incompatible checkpoint {key}")
            record = entry["event"]
            check_move(self.c, aid, known, record)
            require(
                {k: record[k] for k in header} == header,
                "checkpoint does not match mailbox",
            )
        else:
            value, calls, prompt_hash = ask(
                self.c, aid, day, known, inbox, past, self.provider, self.seed
            )
            record = {**header, **value, "calls": calls, "promptHash": prompt_hash}
            self.cache["events"][key] = {"sig": sig, "event": record}
        self.snapshot = record
        sent = {k: record[k] for k in ("card", "say")}
        actions = [
            {
                "type": "TALK",
                "target": record["to"],
                "content": compact(sent),
                "record": {k: record[k] for k in ("day", "to", "card", "say", "vote", "move")},
            },
            {"type": "DONE", "target": "", "content": ""},
        ]
        state = {
            "attention": self.c["cards"][sent["card"]]["title"],
            "goals": self.c["moves"][record["move"]]["label"],
            "context": [self.c["choices"][record["vote"]]["value"]],
        }
        return actions, "assistant", {"cognitive_state": state}, []


def simulate(c, provider, seed=17, checkpoint=None, progress=print, reference=None):
    """Run both arms. Interruptions resume from complete events if a checkpoint is given."""
    check_case(c)
    sig = digest([digest(c), seed, provider.name, PROMPT_REVISION, version("tinytroupe")])
    if reference is not None:
        audit(reference)
        base = reference["case"]
        candidate = {**base, "fork": {**base["fork"], "first": c["fork"]["first"]}}
        ref = reference["meta"]
        require(digest(candidate) == digest(c), "only the first recipient may differ")
        require(
            (ref["model"], ref["seed"], ref["prompt"], ref["version"])
            == (provider.name, seed, PROMPT_REVISION, version("tinytroupe")),
            "reference configuration mismatch",
        )
        sig = digest([sig, digest(reference)])
    memo = {"signature": sig, "events": {}, "usage": {}}
    if checkpoint and Path(checkpoint).exists():
        memo = load(checkpoint)
        require(
            memo["signature"] == sig,
            "case, model, seed or code changed, use a new checkpoint",
        )
        provider.restore(memo["usage"])

    def flush():
        memo["usage"] = provider.usage()
        if checkpoint:
            dump(checkpoint, memo)

    paths = {}
    try:
        for side in SIDES:
            TinyPerson.clear_agents()
            TinyWorld.clear_environments()
            people = []
            for aid, a in c["agents"].items():
                policy = LetterPolicy(c, provider, seed, memo)
                policy.side = side
                policy.reference = reference
                p = TinyPerson(aid, action_generator=policy)
                # Similarity alone cannot invalidate two independently sampled decisions.
                p.enable_basic_action_repetition_prevention = False
                p.define("occupation", a["role"])
                p.define("purpose", a["goal"])
                p.define("alias", a["name"])
                people.append(p)
            town = PostOffice(people)
            town.workers = max(1, min(6, getattr(provider, "workers", 1)))
            paths[side] = []
            for day in range(1, 8):
                town.begin(day, releases(c, side, day))
                result = town.run(
                    1,
                    return_actions=True,
                    randomize_agents_order=False,
                    parallelize=town.workers > 1,
                )[0]
                require(
                    len(town.mail) == len(people) and len(result) == len(people),
                    "uncommitted letter",
                )
                events = [p.action_generator.snapshot for p in people]
                paths[side].append(events)
                flush()
                progress(
                    f"{side:>5}  D{day}  {''.join(e['vote'] for e in events)}  "
                    f"reach {sum(c['fork']['card'] in e['known'] for e in events)}/6  "
                    f"{provider.calls} requests"
                )
        meta = {
            "model": provider.name,
            "engine": "tinytroupe",
            "version": version("tinytroupe"),
            "seed": seed,
            "prompt": PROMPT_REVISION,
            "usage": provider.usage(),
            "distinct": len(memo["events"]),
            "delivery": "next-morning",
        }
        if reference is not None:
            meta["sharedWith"] = digest(reference)
            meta["reusedCalls"] = sum(
                e["calls"] for es in reference["paths"]["open"] for e in es
            )
            meta["reusedTurns"] = len(c["agents"]) * len(c["days"])
        return package(c, paths, meta)
    finally:
        flush()
        TinyWorld.clear_environments()
        TinyPerson.clear_agents()
