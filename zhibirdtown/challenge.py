"""Build a courier with one function. No model calls, network, accounts or dependencies."""

from __future__ import annotations

import argparse
import csv
import itertools
import re
import sys
from collections.abc import Callable
from dataclasses import dataclass
from fractions import Fraction
from functools import lru_cache

from claimtown.gallery import boats
from claimtown.protocol import load, require

from .couriers import ARMS, grade, lineup, observation, record_table
from .story import BOOK, CAST, IDS, MOVES, ROOT

DEFAULT = "ni6f"
RULES = tuple("".join(x) for x in itertools.product("cn", "oib", "23456", "fr"))
LINKS = tuple(CAST[i]["links"] for i in IDS)


@dataclass(frozen=True)
class Turn:
    """A morning's information. The table is available on Saturday only."""

    route: str
    seen: int
    lights: int
    readers: tuple[str, ...] | None
    order: str
    ledger: tuple[tuple[int, ...], ...]

    def contacts(self, recipient: str) -> str:
        require(recipient in tuple(IDS), "unknown contact")
        return LINKS[IDS.index(recipient)]


@dataclass(frozen=True)
class Result:
    first: str
    pair: int
    route: str
    paper: str
    informed: int
    lights: int
    correct: int
    win: bool

    @property
    def url(self):
        link = "https://zhibird.github.io/zhibirdtown/"
        return f"{link}#r={self.route}&paper={self.paper}"


def equal_mix(turn: Turn) -> str:
    """Use the two equally weighted rates for each boat."""
    require(len(turn.ledger) == 2, "the ledger arrives on Saturday")
    spark, mist = [(Fraction(a, b) + Fraction(c, d)) / 2 for a, b, c, d in turn.ledger]
    return "A" if spark > mist else "C" if mist > spark else "B"


def policy(code: str) -> Callable[[Turn], str]:
    """The same four switches as the in-browser coaching panel."""
    require(isinstance(code, str) and code in RULES, "invalid rule")
    _, priority, threshold, tie = code

    def choose(t: Turn) -> str:
        if t.ledger:
            return equal_mix(t)
        order = t.order if tie == "f" else t.order[::-1]
        if t.seen >= int(threshold) and t.lights < 4:
            return order[0].upper()
        # A direct delivery proves the recipient holds a log in either arm.
        known = set(t.readers if t.readers is not None else (i for i in t.route if i.islower()))
        options = [i for i in order if i not in known] or list(order)
        if priority == "i":
            return min(options, key=lambda i: sum(i in t.contacts(j) for j in known))
        if priority == "b":
            return max(options, key=lambda i: len(set(t.contacts(i)) - known))
        return options[0]

    return choose


class Challenge:
    """Local evaluator for trusted player code. Never gives a policy the answer table."""

    def __init__(self):
        self._book = load(BOOK)
        table = record_table(self._book)
        ledger = tuple(
            (*row["calm"], *row["rough"]) for row in boats(ROOT / "scenarios" / "manifest.csv")
        )

        @lru_cache(maxsize=4096)
        def visible(route, arm, n):
            obs = observation(table, route, arm, n)
            return Turn(
                route,
                obs["seen"],
                obs["lights"],
                tuple(obs["readers"]) if arm == "names" else None,
                obs["order"],
                ledger if len(route) == 3 else (),
            )

        self._visible = visible

    def play(self, choose: Callable[[Turn], str], *, arm: str = "names") -> list[Result]:
        require(arm in ARMS, "choose counts or names")
        rows = []
        for first, n, view in lineup():
            if arm != view:
                continue
            route = first
            for _ in range(2):
                pick = choose(self._visible(route, arm, n))
                require(
                    type(pick) is str and pick in tuple(MOVES), "visit must be a..f or A..F"
                )
                route += pick
            paper = choose(self._visible(route, arm, n))
            require(
                type(paper) is str and paper in ("A", "B", "C"), "headline must be A, B or C"
            )
            score = grade(self._book, route, paper)
            rows.append(
                Result(
                    first,
                    n + 1,
                    route,
                    paper,
                    score["informed"],
                    score["lights"],
                    score["correct"],
                    score["win"],
                )
            )
        return rows

    def score(self, code=DEFAULT):
        actor = policy(code)
        return self.play(actor, arm="counts" if code[0] == "c" else "names")


def summary(rows):
    return {
        "cleared": sum(r.win for r in rows),
        "games": len(rows),
        "reached_six": sum(r.informed == 6 for r in rows),
        "distinct_routes": len({r.route for r in rows}),
        "lights": sum(r.lights for r in rows),
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "code",
        nargs="?",
        default=DEFAULT,
        help="view c/n, aim o/i/b, light threshold 2/3/4/5/6, ties f/r",
    )
    ap.add_argument("--csv", action="store_true", help="emit every play")
    ap.add_argument("--all", action="store_true", help="score all 60 rule settings")
    args = ap.parse_args()
    if not re.fullmatch("[cn][oib][23456][fr]", args.code):
        ap.error("example code ni6f")
    game = Challenge()
    if args.csv:
        writer = csv.writer(sys.stdout, lineterminator="\n")
        writer.writerow(
            ["code", "first", "pair", "route", "paper", "informed", "lights", "correct", "win"]
        )
    for code in RULES if args.all else [args.code]:
        rows = game.score(code)
        if args.csv:
            for r in rows:
                writer.writerow(
                    [
                        code,
                        r.first,
                        r.pair,
                        r.route,
                        r.paper,
                        r.informed,
                        r.lights,
                        r.correct,
                        int(r.win),
                    ]
                )
        else:
            print(code, summary(rows))
            if not args.all:
                print("https://zhibird.github.io/zhibirdtown/#view=coach&rule=" + code)


if __name__ == "__main__":
    main()
