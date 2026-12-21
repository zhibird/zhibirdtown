"""Core checks run on vanilla Python without credentials or third-party packages."""

import copy
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch

from claimtown.decision import ask, messages, parse, validate_text
from claimtown.protocol import audit, check_case, digest, load, releases
from claimtown.providers import OpenAI
from claimtown.viewer import build_html
from scenarios.check_ferry import difference, rates

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "scenarios"


class ReplayTests(unittest.TestCase):
    def setUp(self):
        self.r = load(EXAMPLES / "pilot.json")
        self.c = self.r["case"]

    def test_auditable_release(self):
        self.assertEqual(self.c, load(EXAMPLES / "ferry.json"))
        self.assertEqual(releases(self.c, "quiet", 3)["c"], ["W"])
        self.assertEqual(releases(self.c, "quiet", 3)["b"], [])
        self.assertTrue(all(k == ["W"] for k in releases(self.c, "open", 3).values()))
        stats = audit(self.r)
        self.assertEqual(len(stats["quiet"][-1]["reach"]), 2)
        self.assertEqual(len(stats["open"][-1]["reach"]), 6)
        self.assertEqual(self.r["meta"]["distinct"], 72)

    def test_tampering(self):
        for key, value in [
            ("id", "f"),
            ("card", "W"),
            ("vote", "Z"),
            ("move", "30"),
            ("to", "a"),
            ("inbox", [{"from": "b", "card": "H", "say": "Invented"}]),
            ("day", 4),
            ("known", ["H", "W"]),
            ("issued", []),
            ("calls", 0),
            ("promptHash", ""),
        ]:
            with self.subTest(key=key):
                bad = copy.deepcopy(self.r)
                for side in bad["paths"].values():
                    side[0][0][key] = value
                with self.assertRaises(ValueError):
                    audit(bad)

    def test_unknown_card_at_fork(self):
        e = self.r["paths"]["quiet"][2][0]
        self.assertNotIn("W", e["known"])
        e["card"] = "W"
        with self.assertRaisesRegex(ValueError, "invalid card"):
            audit(self.r)

    def test_same_day_relay_impossible(self):
        turn = self.r["paths"]["quiet"][2][2]
        self.assertEqual(turn["card"], "W")
        idx = list(self.c["agents"]).index(turn["to"])
        self.r["paths"]["quiet"][2][idx]["known"].append("W")
        with self.assertRaisesRegex(ValueError, "forged"):
            audit(self.r)

    def test_fixed_prefix(self):
        self.r["paths"]["open"][1][0]["say"] = "Changed before the release"
        with self.assertRaisesRegex(ValueError, "pre-fork"):
            audit(self.r)

    def test_modified_manifest(self):
        self.c["question"] = "Rewrite"
        with self.assertRaisesRegex(ValueError, "altered"):
            audit(self.r)

    def test_duplicate_and_self_loop(self):
        self.c["days"][1]["release"]["W"] = "*"
        with self.assertRaises(ValueError):
            check_case(self.c)
        self.c["days"][1]["release"].pop("W")
        self.c["agents"]["a"]["links"] = "aba"
        with self.assertRaises(ValueError):
            check_case(self.c)

    def test_prompt_has_no_unseen_evidence(self):
        c = load(EXAMPLES / "wager.json")
        text = messages(c, "a", 3, ["H"], [], [])[1]["content"]
        self.assertNotIn(c["cards"]["W"]["fact"], text)
        self.assertNotIn("90/100", text)
        self.assertNotIn("quiet", text)
        self.assertNotIn("secret", text)

    def test_rotation_and_held_evidence(self):
        c = load(EXAMPLES / "wager.json")
        prev = [dict(day=1, to="c", card="H", vote="B", move="1", say="Who ran the boat?")]
        prompt = messages(c, "a", 2, ["H"], [], prev)[1]["content"]
        self.assertNotIn("c=Ada", prompt)
        obj = dict(to="c", card="H", vote="A", move="2", say="Let us compare both crews.")
        with self.assertRaises(ValueError):
            validate_text(c, "a", ["H"], prev, obj)
        obj.update(to="b", card="W")
        with self.assertRaises(ValueError):
            validate_text(c, "a", ["H"], prev, obj)

    def test_numeric_guard_and_json(self):
        letter = parse(
            '{"to":"C","vote":"b","card":"h","move":2,"say":"We saw 999 late boats"}'
        )
        self.assertEqual(letter["move"], "2")
        with self.assertRaisesRegex(ValueError, "digits"):
            validate_text(self.c, "a", ["H"], [], letter)
        with self.assertRaises(ValueError):
            parse('{"vote":"A"}')
        with self.assertRaises(ValueError):
            parse('["vote"]')

    def test_genuine_repeat_is_flagged_after_retries(self):
        obj = {
            "to": "b",
            "card": "H",
            "say": "The headline cannot settle this.",
            "vote": "B",
            "move": "4",
        }

        class Repeat:
            def complete(self, *_):
                return json.dumps(obj)

        record, calls, _ = ask(self.c, "a", 2, ["H"], [], [dict(**obj, day=1)], Repeat(), 17)
        self.assertEqual(calls, 4)
        self.assertEqual(record["repeatOf"], 1)
        self.assertEqual(record["say"], obj["say"])

    def test_invalid_output_has_bounded_retries(self):
        class Invalid:
            calls = 0

            def complete(self, *_):
                self.calls += 1
                return "no"

        bad = Invalid()
        with self.assertRaises(RuntimeError):
            ask(self.c, "a", 1, ["H"], [], [], bad, 17)
        self.assertEqual(bad.calls, 4)

    def test_html_is_inert(self):
        self.c["title"] = "</title><img src=x onerror=alert(1)>"
        self.c["intro"] = '</script><script>alert("hello")</script>'
        self.r["caseHash"] = digest(self.c)
        page = build_html(self.r)
        self.assertNotIn(self.c["title"], page)
        self.assertNotIn(self.c["intro"], page)
        self.assertIn("connect-src 'none'", page)
        self.assertNotIn("@@RUN@@", page)
        payload = page.split('id="data">', 1)[1].split("</script>", 1)[0]
        self.assertEqual(json.loads(payload)["run"], self.r)

    def test_check_arithmetic(self):
        d = difference(rates())
        self.assertEqual(d["all"], 0.5)
        self.assertLess(d["calm"], 0)
        self.assertLess(d["rough"], 0)
        self.assertAlmostEqual(float(d["equal mix"]), -0.085)

    def test_budget_refuses_before_connecting(self):
        with (
            patch.dict(os.environ, {"OPENAI_API_KEY": "dummy"}),
            patch("http.client.HTTPSConnection") as conn,
        ):
            api = OpenAI("gpt-6.2-sol", 0.00001)
            with self.assertRaises(RuntimeError):
                api.complete([{"role": "user", "content": "test"}], 1)
            conn.assert_not_called()
            self.assertEqual(api.calls, 0)

    def test_mock_api(self):
        with (
            patch.dict(os.environ, {"OPENAI_API_KEY": "dummy"}),
            patch("http.client.HTTPSConnection") as conn,
        ):
            reply = conn.return_value.getresponse.return_value
            reply.status = 200
            reply.read.return_value = json.dumps(
                {
                    "usage": {"input_tokens": 50, "output_tokens": 120},
                    "status": "completed",
                    "output": [
                        {
                            "type": "message",
                            "content": [{"type": "output_text", "text": "hello"}],
                        }
                    ],
                }
            )
            api = OpenAI("gpt-6.2-sol", 1)
            self.assertEqual(api.complete([{"role": "user", "content": "test"}], 1), "hello")
            self.assertEqual(conn.call_args.args[0], "api.openai.com")
            self.assertAlmostEqual(api.spend, 0.0013)
            self.assertEqual(api.calls, 1)
            payload = json.loads(conn.return_value.request.call_args.args[2])
            self.assertIs(payload["store"], False)
            self.assertNotIn("tools", payload)
            self.assertNotIn("dummy", json.dumps(api.usage()))


if __name__ == "__main__":
    unittest.main()
