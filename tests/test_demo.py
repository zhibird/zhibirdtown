"""Compare what a visitor can see and download with the game engine."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import unittest
from copy import deepcopy

from claimtown.protocol import digest, load
from zhibirdtown import demo
from zhibirdtown.harbor import IDS, settle, start
from zhibirdtown.live_page import ROOT


class Demo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.takes = load(demo.TAKES)
        cls.bundle = demo.data()

    def test_browser_bundle(self):
        html = demo.OUTPUT.read_text(encoding="utf8")
        raw = re.search(r'<script type="application/json" id="archive">(.*?)</script>', html)
        self.assertEqual(json.loads(raw[1]), json.loads(json.dumps(self.bundle)))
        self.assertIn("connect-src 'none'", html)
        self.assertNotIn("fetch(", html)
        self.assertNotIn("api.openai.com", html)
        self.assertNotIn("@@PLAYER@@", html)
        self.assertNotIn("Authorization: Bearer", html)

    def test_no_extra_note_or_fields(self):
        run = demo.load_run("local")
        for field in ("visitor", "metadata"):
            bad = deepcopy(run)
            bad["turns"][-1][field] = {"to": "a", "text": "热茶。"}
            m = {**self.takes["local"], "digest": digest(bad)}
            with self.assertRaises(ValueError):
                demo.check_take("local", m, bad)
        with self.assertRaises(ValueError):
            demo.check_take("local", {**self.takes["local"], "engine": "OpenAI API"}, run)
        with self.assertRaises(ValueError):
            demo.check_take("local", {**self.takes["local"], "requests": 1}, run)

    def test_raw_choices_follow_the_story(self):
        a = demo.inspect("first", 24, "b")
        self.assertEqual(a["before"]["with_me"], ["d"])
        self.assertEqual(a["event"]["heard"], [])
        self.assertEqual(a["before"]["inbox"][0]["from"], "d")
        message = demo.inspect("movie", 64, "c")
        self.assertEqual(message["before"]["inbox"][-1]["from"], "visitor")
        self.assertFalse(
            any(
                x["from"] == "visitor"
                for x in demo.inspect("movie", 64, "b")["before"]["inbox"]
            )
        )
        with self.assertRaises(ValueError):
            demo.inspect("first", 0, "b")
        with self.assertRaises(ValueError):
            demo.load_run("../personal")

    def test_claimed_screening_and_real_screening(self):
        missing = demo.inspect("local", 93, "d")
        self.assertEqual(missing["event"]["job"], "show")
        self.assertFalse(missing["event"]["ok"])
        self.assertEqual(set(missing["event"]["missing"]), {"bulb", "film", "machine"})
        self.assertEqual(missing["screenings"], [])
        self.assertEqual(missing["source"], "local")
        self.assertEqual(demo.source_at("local", 90, self.takes), "first")
        self.assertEqual(demo.source_at("local", 91, self.takes), "local")
        self.assertEqual(
            demo.inspect("movie", 67, "c")["screenings"][0]["audience"], ["b", "c"]
        )

    def test_playlists_point_to_real_lines(self):
        valid = self.bundle["clips"]
        runs = {k: {"turns": ([{"visitor": None}] * t["n"])} for k, t in self.takes.items()}
        for v in ([0, "c"], [1, "v"], [1, "condor"], [999999, "b"]):
            with self.subTest(beat=v), self.assertRaises(ValueError):
                demo.check_playlist([{**valid[0], "beats": [v, [9, "e"]]}], runs)
        self.assertEqual(
            sum(1 for _ in demo.rows(self.bundle)),
            sum(t["n"] - t["fork"] for t in self.takes.values()),
        )
        api = [x for x in demo.rows(self.bundle) if x["run"] in demo.FORKS]
        self.assertEqual(231, len(api))
        self.assertEqual(sum(len(x["choices"]) for x in api), 1386)

    @unittest.skipUnless(shutil.which("node"), "Node 18+ required for the JS comparison.")
    def test_every_mailbox_and_export(self):
        blob = subprocess.check_output(["node", "tests/demo.cjs", "--probe"], cwd=ROOT)
        observed = json.loads(blob)
        self.assertEqual(observed["rows"], list(demo.rows(self.bundle)))
        cursor = iter(observed["receipts"])
        for k, m in self.takes.items():
            record = observed["saved"][k]
            self.assertEqual(digest(record), m["digest"])
            before = start()
            for n, line in enumerate(record["turns"], 1):
                after, events = settle(before, line["choices"], line["visitor"])
                self.assertEqual(events, line["events"])
                source = demo.source_at(k, n, self.takes)
                for i in IDS:
                    target = demo.describe(k, n, i, source, self.takes, before, line, after)
                    target["name"] = list(target["name"])
                    self.assertEqual(target, next(cursor), (k, n, i))
                before = after
        self.assertIsNone(next(cursor, None))
