"""Verify the public claims and every downloadable pair with no model calls."""

import csv
import io
import json
import unittest
from copy import deepcopy

from claimtown.gallery import IDS, LABELS, ROOT, expand, gallery, outcomes, validate_block
from claimtown.protocol import audit, digest, load


class GalleryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.case = load(ROOT / "scenarios" / "wager.json")
        cls.blocks = {k: load(ROOT / "replays" / f"{k}.json") for k in LABELS}

    def test_pairs_have_one_shared_open_week_per_label(self):
        retained = requests = 0
        for label, block in self.blocks.items():
            ref = validate_block(self.case, block, label)
            for first in IDS:
                with self.subTest(replicate=label, first=first):
                    pair = expand(self.case, block, first)
                    trace = audit(pair)
                    self.assertEqual(trace["quiet"][2]["reach"], [first])
                    self.assertEqual(trace["open"][2]["reach"], list(IDS))
                    self.assertEqual(pair["paths"]["open"], ref["paths"]["open"])
                    self.assertEqual(pair["paths"]["quiet"][:2], ref["paths"]["quiet"][:2])
                    meta = pair["meta"]
                    retained += meta["distinct"] - meta.get("reusedTurns", 0)
                    requests += meta["usage"]["calls"]
                    if first != self.case["fork"]["first"]:
                        self.assertEqual(meta["sharedWith"], digest(ref))
                        self.assertEqual(meta["reusedTurns"], 42)
        self.assertEqual((retained, requests), (666, 689))

    def test_recalculate_all_outcomes(self):
        table = outcomes()
        self.assertEqual(table, (ROOT / "replays" / "outcomes.csv").read_text(encoding="utf-8"))
        rows = list(csv.DictReader(io.StringIO(table)))
        self.assertEqual(len(rows), 147)
        self.assertEqual(len({(r["replicate"], r["first"], r["day"]) for r in rows}), 147)
        self.assertTrue(
            all(r["holder_vote_mismatches"] == r["spark_votes"] == "0" for r in rows)
        )
        self.assertTrue(all(int(r["mist_votes"]) + int(r["undecided"]) == 6 for r in rows))
        coverage = {}
        for r in rows:
            if r["day"] == "7":
                coverage.setdefault(r["first"], []).append(int(r["log_holders"]))
        self.assertEqual(
            coverage,
            {
                "Mina": [5, 6, 6],
                "Kit": [5, 5, 6],
                "Ada": [5, 5, 5],
                "Sol": [6, 6, 6],
                "Rue": [6, 6, 6],
                "Pip": [6, 6, 6],
                "Everyone": [6, 6, 6],
            },
        )

    def test_corrupted_archive_rejected(self):
        block = deepcopy(self.blocks["17"])
        block["tails"]["b"]["tail"][-1][0]["say"] = "A different final letter."
        with self.assertRaisesRegex(ValueError, "digest"):
            expand(self.case, block, "b")

    def test_illustrated_scenes_are_in_the_archive(self):
        quiet = self.blocks["17"]["tails"]["c"]["tail"]
        thursday = [e["to"] for e in quiet[1] if e["card"] == "W"]
        self.assertEqual(thursday, ["a", "a"])
        self.assertNotIn("W", quiet[-1][3]["known"])
        self.assertEqual((quiet[-1][1]["to"], quiet[-1][1]["card"]), ("d", "W"))
        pip = self.blocks["17"]["tails"]["f"]["tail"][1][5]
        self.assertEqual(pip["to"], "c")
        self.assertIn("nine percentage points", pip["say"])

    def test_viewer_is_current_and_uses_the_same_contacts_in_both_languages(self):
        page = gallery()
        self.assertEqual(page, (ROOT / "index.html").read_text(encoding="utf-8"))
        payload = page.split('id="data">', 1)[1].split("</script>", 1)[0]
        data = json.loads(payload)
        self.assertEqual(data["notes"]["forks"]["byRun"], self.blocks)
        zh = data["notes"]["zh"]
        self.assertEqual(len(zh["letters"]), 467)
        self.assertEqual(set(zh["case"]["cards"]), set(self.case["cards"]))
        for aid in IDS:
            self.assertEqual(
                zh["case"]["agents"][aid]["links"], self.case["agents"][aid]["links"]
            )
        self.assertEqual(
            [d["release"] for d in zh["case"]["days"]],
            [d["release"] for d in self.case["days"]],
        )
