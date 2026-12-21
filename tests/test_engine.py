"""Integration with the pinned TinyTroupe package, using a scripted test double."""

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

from claimtown.__main__ import isolated
from claimtown.protocol import audit, load
from claimtown.providers import Usage

CASE = Path(__file__).resolve().parents[1] / "scenarios" / "wager.json"


class TestProvider(Usage):
    name = "test-double"

    def __init__(self, limit=100):
        super().__init__()
        self.limit = limit

    def complete(self, messages, seed):
        if self.calls >= self.limit:
            raise InterruptedError("simulated interruption")
        self.calls += 1
        user = messages[1]["content"]
        card = "W" if "W | " in user else "H"
        to = user.split("You may write to: ")[1][0]
        return json.dumps(
            {
                "card": card,
                "to": to,
                "vote": "A",
                "move": "1",
                "say": "Please verify the schedule against "
                + chr(65 + seed % 25)
                + chr(65 + (seed // 25) % 25)
                + chr(65 + (seed // 625) % 25)
                + ".",
            }
        )


@unittest.skipUnless(importlib.util.find_spec("tinytroupe"), "optional TinyTroupe integration")
class LiveWorld(unittest.TestCase):
    def test_recipient_fork_reuses_only_unchanged_episodes(self):
        with isolated():
            from claimtown.world import simulate

            reference = simulate(load(CASE), TestProvider(), 17, progress=lambda _: None)
            case = load(CASE)
            case["fork"]["first"] = "d"
            engine = TestProvider()
            engine.workers = 3
            fork = simulate(case, engine, 17, progress=lambda _: None, reference=reference)
            self.assertEqual(fork["paths"]["open"], reference["paths"]["open"])
            self.assertEqual(fork["paths"]["quiet"][:2], reference["paths"]["quiet"][:2])
            self.assertEqual(audit(fork)["quiet"][2]["reach"], ["d"])
            self.assertEqual(fork["meta"]["usage"]["calls"], 30)
            self.assertEqual(fork["meta"]["reusedTurns"], 42)
            case["cards"]["W"]["fact"] = "A different log"
            with self.assertRaises(ValueError):
                simulate(case, TestProvider(), 17, reference=reference)

    def test_resume_and_replay(self):
        with isolated(), tempfile.TemporaryDirectory() as td:
            from claimtown.world import simulate

            dest = Path(td) / "test.partial.json"
            case = load(CASE)
            with self.assertRaises(InterruptedError):
                simulate(case, TestProvider(15), 17, dest, lambda _: None)
            self.assertEqual(len(load(dest)["events"]), 15)
            with self.assertRaises(ValueError):
                simulate(case, TestProvider(), 31, dest, lambda _: None)
            out = simulate(case, TestProvider(), 17, dest, lambda _: None)
            self.assertEqual(out["meta"]["usage"]["calls"], 72)
            replay = simulate(case, TestProvider(0), 17, dest, lambda _: None)
            self.assertEqual(out, replay)
            check = audit(out)
            self.assertEqual(check["quiet"][2]["reach"], ["c"])
            self.assertGreater(len(check["quiet"][3]["reach"]), 1)
            self.assertEqual(len(check["open"][2]["reach"]), 6)
            self.assertEqual(out["paths"]["quiet"][:2], out["paths"]["open"][:2])
            self.assertNotIn("W", out["paths"]["quiet"][2][0]["known"])


if __name__ == "__main__":
    unittest.main()
