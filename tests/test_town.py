"""Rules, memory, consent and resumption with no external services."""

import io
import json
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from copy import deepcopy
from pathlib import Path
from unittest.mock import patch

from claimtown.protocol import load
from claimtown.providers import Usage
from zhibirdtown.__main__ import main, play
from zhibirdtown.compiler import compile_book, groups
from zhibirdtown.interviews import chat_prompt, doors, parse_chat
from zhibirdtown.night import night_prompt, parse_night, situations
from zhibirdtown.story import CASE, IDS, parse, perception, prompt, start, step, view_key


def card(job="light", to="-", vote="B"):
    return dict(
        job=job,
        to=to,
        vote=vote,
        mood="curious",
        say="Have you checked the weather log?",
        zh="你核对过天气表吗？",
        thought="I wonder how the tide will turn.",
        mind="我好奇潮水会怎么变。",
    )


class Player(Usage):
    name = "scripted-actor"

    def complete(self, messages, seed):
        self.calls += 1
        last = (
            "Saturday morning. The ballot" in messages[1]["content"]
            or "No more deliveries" in messages[1]["content"]
        )
        return json.dumps(card("vote" if last else "light"), ensure_ascii=False)


class Rules(unittest.TestCase):
    def test_unrelated_visits_are_indistinguishable(self):
        s = start()
        x = perception(s, "a", "d", 0)
        y = perception(s, "a", "F", 0)
        self.assertEqual(x, y)
        self.assertEqual(view_key(x), view_key(y))
        self.assertNotIn(CASE["cards"]["W"]["fact"], prompt(x)[1]["content"])
        self.assertNotIn(CASE["cards"]["W"]["fact"], chat_prompt(x)[1]["content"])
        z = perception(s, "a", "a", 0)
        self.assertNotEqual(view_key(x), view_key(z))
        self.assertIn(CASE["cards"]["W"]["fact"], prompt(z)[1]["content"])

    def test_one_night_delay(self):
        s = start()
        rows = {i: card() for i in IDS}
        rows["c"] = card("copy", "e")
        before = deepcopy(s)
        dst = step(s, "c", 0, rows)
        self.assertEqual(s, before)
        self.assertEqual([i for i in IDS if dst[i]["holds"]], ["c", "e"])
        self.assertTrue(dst["e"]["inbox"])
        self.assertFalse(dst["d"]["inbox"])
        self.assertEqual(sum(x["lamps"] for x in dst.values()), 5)
        rows["e"] = card("copy", "a")
        with self.assertRaisesRegex(ValueError, "unseen|do not hold"):
            step(s, "c", 0, rows)
        self.assertTrue(step(dst, "E", 1, rows)["a"]["holds"])

    def test_remarks_are_not_copies(self):
        s = start()
        rows = {i: card() for i in IDS}
        rows["a"] = card("tell", "c", "A")
        outcome = step(s, "B", 0, rows)
        self.assertEqual(sum(x["holds"] for x in outcome.values()), 0)
        self.assertEqual(sum(x["lamps"] for x in outcome.values()), 6)
        self.assertTrue(outcome["c"]["inbox"])

    def test_invalid_moves(self):
        v = perception(start(), "a", "b", 0)
        for bad in [
            card("copy", "b"),
            card("ask", "d"),
            card("vote"),
            card("light", "c"),
            {**card(), "extra": 0},
            {**card(), "say": "<untrusted>"},
            {**card(), "zh": "?"},
            {**card(), "say": "Hidden trip count 56789"},
            card("light", vote="mist"),
        ]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                parse(bad, v)
        with self.assertRaises(ValueError):
            parse(card("ask", "b"), perception(start(), "a", "", 3))

    def test_information_set_compaction(self):
        distinct, paths = groups({"": start()}, 0)
        self.assertEqual(len(distinct), 18)
        self.assertEqual(len(paths), 12)
        self.assertEqual(paths["a"][1:], paths["A"][1:])
        self.assertNotEqual(paths["a"][0], paths["A"][0])

    def test_one_route_uses_only_twenty_four_decisions(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Player()
            kw = dict(provider=p, checkpoints=Path(tmp))
            original = play("aBc", **kw)
            self.assertEqual(original["result"]["lights"], 19)
            self.assertEqual(p.calls, 24)
            again = play("aBc", **kw)
            self.assertEqual(again, original)
            self.assertEqual(p.calls, 24)
            with self.assertRaises(ValueError):
                play("../", **kw)

    def test_world_compiler_and_interview_lookup(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Player()
            book = compile_book(p, tmp, through=1, reporter=lambda _: None)
            self.assertEqual(p.calls, len(book["keys"]))
            v, registry = doors(book)
            self.assertEqual(len(registry), 157)
            self.assertEqual(registry["a"][2], registry["b"][2])
            self.assertNotEqual(registry["a"][0], registry["b"][0])
            line = ["Ask Kit for a weather report.", "请基特核对天气。"]
            self.assertTrue(
                parse_chat(dict(fact=line, people=line, night=line), v[registry[""][0]])
            )
            with self.assertRaises(ValueError):
                parse_chat(dict(fact=line, people=line, night=line), v[registry[""][1]])

    def test_fresh_provider_requires_consent(self):
        with tempfile.TemporaryDirectory() as tmp, patch("claimtown.providers.OpenAI") as api:
            out = Path(tmp) / "new.json"
            with self.assertRaises(SystemExit) as exc, redirect_stderr(io.StringIO()) as stderr:
                main(["new", "aBc", "--out", str(out), "--budget", "2"])
            self.assertEqual(exc.exception.code, 2)
            self.assertIn("allow-upload", stderr.getvalue())
            api.assert_not_called()
            self.assertFalse(out.exists())
            api.return_value = Player()
            with redirect_stdout(io.StringIO()):
                main(["new", "aBc", "--allow-upload", "--out", str(out), "--budget", "2"])
            self.assertEqual(load(out)["usage"]["calls"], 24)
            self.assertEqual(
                load(out.with_suffix(".partial") / "receipt.json")["usage"]["calls"], 24
            )

    def test_evening_policy_keys_and_errors(self):
        codes = list(situations())
        self.assertEqual(len(set(codes)), 1440)
        self.assertNotIn("aA000W0", codes)
        self.assertNotIn("aB111-1", codes)
        hidden = night_prompt("bC010Q0")[1]["content"]
        self.assertNotIn(CASE["cards"]["W"]["fact"], hidden)
        proposed = dict(
            job="copy",
            target="fresh",
            vote="C",
            mood="wary",
            say="A log for you.",
            zh="原件给你。",
        )
        self.assertEqual(parse_night(proposed, "bC110Q0"), proposed)
        with self.assertRaises(ValueError):
            parse_night(proposed, "bC010Q0")
        with self.assertRaises(ValueError):
            parse_night({**proposed, "job": "light", "target": "-"}, "bC111Q0")
        with self.assertRaises(ValueError):
            parse_night({**proposed, "target": "reply"}, "bC110-0")


if __name__ == "__main__":
    unittest.main()
