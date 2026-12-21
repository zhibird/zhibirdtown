"""Check participant observations and every rule available without programming."""

import json
import shutil
import subprocess
import unittest
from dataclasses import FrozenInstanceError, asdict
from unittest.mock import patch

from examples.courier import choose
from zhibirdtown.challenge import RULES, Challenge, equal_mix, policy, summary
from zhibirdtown.couriers import ARMS
from zhibirdtown.story import IDS, ROOT


class Coach(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.game = Challenge()

    def test_only_visible_information(self):
        for arm in ARMS:
            seen = []

            def inspect(turn, arm=arm, seen=seen):
                seen.append(turn)
                self.assertEqual(
                    set(vars(turn)), {"route", "order", "readers", "seen", "lights", "ledger"}
                )
                self.assertEqual(sorted(turn.order), list(IDS))
                self.assertEqual(turn.readers is None, arm == "counts")
                self.assertEqual(bool(turn.ledger), len(turn.route) == 3)
                if arm == "names":
                    self.assertIn(turn.route[0], turn.readers)
                    self.assertEqual(turn.seen, len(turn.readers))
                if turn.ledger:
                    return equal_mix(turn)
                with self.assertRaises(ValueError):
                    equal_mix(turn)
                return "d"

            with patch("http.client.HTTPSConnection") as network:
                rows = self.game.play(inspect, arm=arm)
                network.assert_not_called()
            self.assertEqual((len(rows), len(seen)), (24, 72))
            self.assertEqual(
                {(r.first, r.pair) for r in rows}, {(i, n) for i in IDS for n in range(1, 5)}
            )
            self.assertTrue(all(r.paper == "C" and r.route == r.first + "dd" for r in rows))
            with self.assertRaises(FrozenInstanceError):
                seen[0].lights = 9000

    def test_example(self):
        for view, won, name in (("c", 13, "counts"), ("n", 15, "names")):
            scores = self.game.play(choose, arm=name)
            self.assertEqual(self.game.score(view + "o4f"), scores)
            self.assertEqual(summary(scores)["cleared"], won)
        bad_headline = self.game.play(lambda t: "A" if t.ledger else choose(t))
        self.assertFalse(any(r.win for r in bad_headline))
        self.assertTrue(any(r.correct == 6 and r.lights >= 4 for r in bad_headline))

    def test_invalid_inputs(self):
        for code in (None, "no1f", "nOOO", "io4h", [], "ni4f?"):
            with self.assertRaises(ValueError):
                policy(code)
        for pick in ("ee", None, ["a"], "", 1, "g"):
            with self.assertRaises(ValueError):
                self.game.play(lambda t, v=pick: v)
        with self.assertRaises(ValueError):
            self.game.play(lambda t: "e")
        with self.assertRaises(ValueError):
            self.game.play(choose, arm="cheat")

    @unittest.skipUnless(shutil.which("node"), "Node 18+ is optional")
    def test_python_browser_parity(self):
        local = subprocess.check_output(
            ["node", "tests/coach.cjs", "--json"], cwd=ROOT, text=True
        )
        browser = json.loads(local)
        self.assertEqual(set(browser), set(RULES))
        self.assertEqual(len(RULES), 60)
        for code in RULES:
            rows = self.game.score(code)
            self.assertEqual(browser[code], [asdict(r) for r in rows], code)


if __name__ == "__main__":
    unittest.main()
