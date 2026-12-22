"""Compare what a visitor can see and download with the game engine."""

from __future__ import annotations

import csv
import io
import json
import re
import shutil
import subprocess
import unittest
import zipfile
from copy import deepcopy

from claimtown.protocol import digest, load
from examples.replay_report import report
from zhibirdtown import demo
from zhibirdtown.harbor import IDS, settle, start
from zhibirdtown.live_page import ROOT, view
from zhibirdtown.session import restore_turn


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

    @unittest.skipUnless(shutil.which("node"), "Node 18+ for the browser download.")
    def test_replay_pack(self):
        raw = subprocess.check_output(
            [
                "node",
                "-e",
                'process.stdout.write(require("./examples/export_replays.cjs").bundle())',
            ],
            cwd=ROOT,
        )
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            self.assertIsNone(archive.testzip())
            files = {
                "LICENSE",
                "README.txt",
                "replay_report.py",
                "turns.jsonl",
                "playlist.json",
                "takes.json",
                "days.csv",
            }
            files.update("saves/" + k + ".json" for k in self.takes)
            for c in self.bundle["clips"]:
                for lang in ("zh", "en"):
                    key = f"subtitles/{c['slug']}.{lang}.srt"
                    self.assertEqual(archive.read(key).count(b" --> "), len(c["beats"]))
                    files.add(key)
            self.assertEqual(set(archive.namelist()), files)
            self.assertEqual(len(archive.namelist()), len(files))
            self.assertEqual(archive.read("LICENSE"), (ROOT / "LICENSE").read_bytes())
            self.assertEqual(
                archive.read("replay_report.py"),
                (ROOT / "examples/replay_report.py").read_bytes(),
            )
            self.assertEqual(json.loads(archive.read("playlist.json")), self.bundle["clips"])
            self.assertEqual(json.loads(archive.read("takes.json")), self.takes)
            self.assertEqual(
                list(map(json.loads, archive.read("turns.jsonl").splitlines())),
                list(demo.rows(self.bundle)),
            )
            days = list(csv.DictReader(io.StringIO(archive.read("days.csv").decode())))
            for k, m in self.takes.items():
                self.assertEqual(
                    digest(json.loads(archive.read(f"saves/{k}.json"))), m["digest"]
                )
                self.assertEqual(sum(int(d["turns"]) for d in days if d["run"] == k), m["n"])
                self.assertEqual(
                    sum(int(d["screenings"]) for d in days if d["run"] == k),
                    self.bundle["takes"][k]["summary"]["shows"],
                )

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

    def test_public_report(self):
        stream = "".join(json.dumps(r) + "\n" for r in demo.rows(self.bundle))
        records = report(io.StringIO(stream), words=["风筝", "水壶"])
        live = records["first"] + records["morning"]
        self.assertEqual(
            [
                live[k]
                for k in (
                    "turns",
                    "decisions",
                    "spoken",
                    "unheard",
                    "letters",
                    "together",
                    "notes",
                )
            ],
            [506, 3036, 2032, 259, 595, 6, 0],
        )
        self.assertEqual([records["morning"]["say/" + k] for k in ("风筝", "水壶")], [158, 174])
        two = report(io.StringIO(stream), days=(4, 5), words=["胶片"])
        totals = (
            "decisions",
            "spoken",
            "unheard",
            "letters",
            "board",
            "together",
            "tried",
            "screened",
            "say/胶片",
        )
        self.assertEqual(
            [two["local"][k] for k in totals], [432, 113, 33, 227, 37, 0, 32, 0, 124]
        )
        self.assertEqual([two["morning"][k] for k in totals], [432, 292, 46, 57, 0, 3, 0, 0, 9])
        five = report(io.StringIO(stream), days=(4, 8), words=["胶片"])
        self.assertEqual(
            [five["local"][k] for k in totals], [1080, 295, 97, 580, 88, 0, 68, 3, 322]
        )
        self.assertEqual(
            [five["morning"][k] for k in totals], [1080, 738, 110, 181, 0, 4, 0, 0, 26]
        )
        self.assertEqual(
            sum(stats["decisions"] for run, stats in records.items() if run != "local"), 3882
        )

    def test_two_sides_of_the_pier(self):
        morning = demo.load_run("morning")
        self.assertEqual(morning["turns"][:90], demo.load_run("first")["turns"])
        self.assertTrue(all(h["visitor"] is None for h in morning["turns"]))
        self.assertTrue(morning["model"].startswith("gpt-6.3-astra (1–90) / gpt-6.1-terra"))
        self.assertEqual(demo.source_at("morning", 90, self.takes), "first")
        self.assertEqual(demo.source_at("morning", 91, self.takes), "morning")
        self.assertEqual(demo.prefix_label("morning", 85), "gpt-6.3-astra")
        self.assertTrue(demo.prefix_label("morning", 99).endswith("(91–99)"))
        for n, i, site in [(24, "b", "d"), (98, "d", "d"), (98, "b", "c")]:
            line = morning["turns"][n - 1]
            self.assertEqual(line["choices"][i]["to"], "here")
            event = line["events"][IDS.index(i)]
            self.assertEqual(event["heard"], [])
            self.assertEqual(event["site"], site)
        self.assertEqual(morning["turns"][97]["choices"]["c"]["site"], "f")
        self.assertTrue(all(e["site"] == "f" for e in morning["turns"][98]["events"]))

    def test_message_arrived_without_the_tin(self):
        pip = demo.inspect("local", 106, "f")
        rue = demo.inspect("local", 107, "e")
        self.assertEqual(pip["choice"]["target"], "e")
        self.assertEqual(pip["event"]["heard"], ["e"])
        self.assertEqual(pip["event"]["reason"], "miss")
        self.assertEqual(pip["event"]["item"], "box")
        self.assertIn("box", pip["after"]["bag"])
        self.assertNotIn("box", rue["before"]["carrying"])
        self.assertNotIn("box", rue["after"]["bag"])
        self.assertIn(
            {"text": pip["choice"]["say"], "from": "f", "kind": "private"},
            rue["before"]["inbox"],
        )

    @unittest.skipUnless(shutil.which("node"), "Node 18+ for cut editing.")
    def test_cuts(self):
        subprocess.run(["node", "tests/cuts.cjs"], cwd=ROOT, check=True, stdout=subprocess.PIPE)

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
            restored = start()
            projected = demo.frame_list(record)
            self.assertEqual(projected[0], view(before, None))
            for n, line in enumerate(record["turns"], 1):
                after, events = settle(before, line["choices"], line["visitor"])
                self.assertEqual(events, line["events"])
                # Compare every diary entry, message, prop, audience and tie,
                # including state that is never shown in the public player.
                restored = restore_turn(restored, line)
                self.assertEqual(restored, after, (k, n))
                self.assertEqual(projected[n], view(after, line), (k, n))
                source = demo.source_at(k, n, self.takes)
                for i in IDS:
                    target = demo.describe(k, n, i, source, self.takes, before, line, after)
                    target["name"] = list(target["name"])
                    self.assertEqual(target, next(cursor), (k, n, i))
                before = after
        self.assertIsNone(next(cursor, None))
