"""The replay contract. This module and the viewer do not depend on an LLM."""

from __future__ import annotations

import hashlib
import json
import re
from collections import Counter
from pathlib import Path

FORMAT = "claimtown/1"
SIDES = ("quiet", "open")
VOTES = ("A", "B", "C")


def digest(obj):
    body = json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(body.encode("utf8")).hexdigest()


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def dump(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    staging = path.with_suffix(path.suffix + ".tmp")
    staging.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    staging.replace(path)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_case(c):
    require(
        isinstance(c.get("id"), str) and re.fullmatch("[a-z0-9-]+", c["id"]),
        "expected a lowercase slug",
    )
    require(
        all(
            isinstance(c.get(k), str) and c[k].strip()
            for k in ("title", "subtitle", "question", "intro")
        ),
        "missing case description",
    )
    require(c.get("speech") in (None, "forecast", "question"), "unknown speech format")
    if c.get("speech") == "question":
        require(c["locale"] == "zh", "question protocol expects zh")
    if c.get("speech") == "forecast":
        require(c["locale"] == "en", "forecast protocol expects en")
    require(c.get("locale") in ("zh", "en"), "locale must be en or zh")
    require(len(c["agents"]) == 6 and len(c["days"]) == 7, "six residents, seven days")
    require(2 <= c["fork"]["day"] <= 6, "schedule release on day 2–6")
    require(set(c["choices"]) == set(VOTES), "need A, B and C positions")
    for ch in c["choices"].values():
        require(ch.get("label") and ch.get("value"), "incomplete ballot")
    for mv in c["moves"].values():
        require(mv.get("label") and mv.get("detail"), "incomplete next step")
    require(set(c["agents"]) == set("abcdef"), "use a..f as the six stable agent IDs")
    require(len(set(a["name"] for a in c["agents"].values())) == 6, "names must be unique")
    for aid, a in c["agents"].items():
        require(a["name"].strip() and a["role"] and a["goal"], "agent needs a persona")
        require(
            isinstance(a["links"], str)
            and a["links"]
            and set(a["links"]) <= set(c["agents"]) - {aid},
            "unknown contact or self-loop",
        )
        require(len(set(a["links"])) == len(a["links"]), "duplicate contact")
    require(
        len(c["sites"]) == 6 and set(c["sites"]) == set(c["agents"]),
        "one base per resident",
    )
    require(c["fork"]["first"] in c["agents"], "unknown first recipient")
    require(c["fork"]["card"] in c["cards"], "unknown fork card")
    for k, v in c["cards"].items():
        require(re.fullmatch(r"[A-Z][A-Z0-9]{0,7}", k), "bad card ID")
        require(all(v.get(i) for i in ("title", "fact", "source")), f"incomplete card {k}")
    used = {c["fork"]["card"]}
    for i, d in enumerate(c["days"]):
        require(
            d.get("title") and d.get("task") and isinstance(d.get("release"), dict),
            "incomplete day",
        )
        for cid, recipients in d["release"].items():
            require(
                cid in c["cards"] and cid not in used,
                f"unknown or re-issued card {cid}",
            )
            used.add(cid)
            require(
                isinstance(recipients, str)
                and (
                    recipients == "*"
                    or (
                        recipients
                        and len(recipients) == len(set(recipients))
                        and set(recipients) <= set(c["agents"])
                    )
                ),
                "invalid recipients",
            )
        if not i:
            require("*" in d["release"].values(), "day one needs a common starting point")
    require(used == set(c["cards"]), "all cards must have a scheduled release")
    require(set(c["moves"]) == set("1234"), "need four follow-ups, IDs 1 through 4")
    return c


def releases(c, side, day, recipient=None):
    """Only the delivery list changes at the fork. No changes to the cast, cards or clock."""
    require(side in SIDES, "unknown timeline")
    assigned = dict(c["days"][day - 1]["release"])
    if day == c["fork"]["day"]:
        assigned[c["fork"]["card"]] = "*" if side == "open" else recipient or c["fork"]["first"]
    return {a: [k for k, r in assigned.items() if r == "*" or a in r] for a in c["agents"]}


def check_move(c, aid, known, obj):
    require(isinstance(obj, dict), "expected one JSON object")
    for key, allowed in [
        ("vote", VOTES),
        ("to", list(c["agents"][aid]["links"])),
        ("card", known),
        ("move", list(c["moves"])),
    ]:
        require(
            isinstance(obj.get(key), str) and obj[key] in allowed,
            f"invalid {key}, use {allowed}",
        )
    line = obj.get("say")
    require(
        isinstance(line, str) and 6 <= len(line.strip()) <= 440,
        "utterance must be 6–440 characters",
    )
    require(
        not re.search(r"[\x00-\x08\x0b-\x1f]|<think>|https?://", line, re.I),
        "plain speech only",
    )
    return {k: obj[k].strip() for k in ["vote", "to", "card", "move", "say"]}


def audit(run):
    """Independently reconstruct inboxes and detect impossible evidence transfers."""
    require(run["format"] == FORMAT, "bad format")
    c = check_case(run["case"])
    require(run["caseHash"] == digest(c), "case was altered")
    ids = list(c["agents"])
    require(set(run["paths"]) == set(SIDES), "both paths required")
    fork = c["fork"]["day"]
    require(
        run["paths"]["quiet"][: fork - 1] == run["paths"]["open"][: fork - 1],
        "pre-fork divergence",
    )
    require(run["meta"]["distinct"] == 6 * (14 - (fork - 1)), "invalid distinct turn count")
    total_calls = 0
    result = {}
    for side, days in run["paths"].items():
        require(len(days) == 7, "expected a week")
        inbox = {i: [] for i in ids}
        holdings = {i: set() for i in ids}
        trace = []
        for d, events in enumerate(days, 1):
            require(
                [e["id"] for e in events] == ids,
                "missing, duplicated or reordered turn",
            )
            delivery = releases(c, side, d)
            outbox = {i: [] for i in ids}
            for e in events:
                aid = e["id"]
                require(e["day"] == d and e["inbox"] == inbox[aid], "incorrect day or inbox")
                require(e["issued"] == delivery[aid], "incorrect scheduled release")
                holdings[aid].update(delivery[aid])
                holdings[aid].update(p["card"] for p in inbox[aid])
                require(
                    e["known"] == sorted(holdings[aid]),
                    f"forged inventory on {side} day {d} agent {aid}",
                )
                check_move(c, aid, e["known"], e)
                repeated = next(
                    (
                        es[ids.index(aid)]["day"]
                        for es in days[: d - 1]
                        if es[ids.index(aid)]["say"] == e["say"]
                    ),
                    None,
                )
                require(e.get("repeatOf") == repeated, "incorrect repetition marker")
                require(
                    1 <= e["calls"] <= 4 and re.fullmatch(r"[a-f0-9]{64}", e["promptHash"]),
                    "invalid turn receipt",
                )
                if side == "quiet" or d >= fork:
                    total_calls += e["calls"]
                if (
                    c.get("speech") in ("forecast", "question")
                    and len(c["agents"][aid]["links"]) > 1
                    and d > 1
                ):
                    require(
                        e["to"] != days[d - 2][ids.index(aid)]["to"],
                        "repeated recipient in rotating protocol",
                    )
                outbox[e["to"]].append({"from": aid, "card": e["card"], "say": e["say"]})
            inbox = outbox
            trace.append(
                {
                    "reach": [i for i in ids if c["fork"]["card"] in holdings[i]],
                    "votes": dict(Counter(e["vote"] for e in events)),
                    "moves": dict(Counter(e["move"] for e in events)),
                }
            )
        result[side] = trace
    reused = run["meta"].get("reusedCalls", 0)
    if reused:
        require(
            re.fullmatch(r"[a-f0-9]{64}", run["meta"].get("sharedWith", ""))
            and reused == sum(e["calls"] for es in run["paths"]["open"] for e in es)
            and run["meta"].get("reusedTurns") == 42,
            "invalid reuse receipt",
        )
    require(
        run["meta"]["usage"]["calls"] + reused >= total_calls,
        "reported usage below logged requests",
    )
    return result


def package(c, paths, meta):
    run = {
        "format": FORMAT,
        "case": c,
        "caseHash": digest(c),
        "paths": paths,
        "meta": meta,
    }
    audit(run)
    return run
