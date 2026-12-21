"""Cross-check the distributable HTML, the archived actors and every route."""

import csv
import io
import json
import unittest
from unittest.mock import patch

from claimtown.protocol import digest, load
from zhibirdtown.__main__ import play
from zhibirdtown.build import (
    GOALS,
    OUTCOMES,
    add_chats,
    bundle,
    night_bundle,
    pack,
    report,
    table,
)
from zhibirdtown.compiler import check_book
from zhibirdtown.couriers import COURIERS, verify_couriers
from zhibirdtown.interviews import QUESTIONS, verify_chats
from zhibirdtown.night import NIGHT, verify_night
from zhibirdtown.story import BOOK, IDS, ROOT, routes


class PublishedEdition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.story = load(BOOK)
        cls.night = load(NIGHT)
        cls.talk = load(QUESTIONS)
        cls.pages = check_book(cls.story, with_index=True)
        cls.day = bundle(cls.story, cls.pages)
        add_chats(cls.day, cls.story, cls.talk)
        cls.day["guests"] = load(COURIERS)
        cls.quay = night_bundle(cls.day, cls.story, cls.night)

    def test_couriers_see_the_right_amount_of_information(self):
        games = self.day["guests"]
        self.assertEqual(verify_couriers(self.story, games), 48)
        for idx in range(0, 48, 2):
            pair = games["plays"][idx : idx + 2]
            self.assertEqual({x["arm"] for x in pair}, {"counts", "names"})
            obs = [dict(x["turns"][0]["observation"]) for x in pair]
            for i, entry in enumerate(pair):
                identifiers = obs[i].pop("readers")
                if entry["arm"] == "names":
                    self.assertIn(entry["first"], identifiers)
                    self.assertEqual(len(identifiers), obs[i]["seen"])
                else:
                    self.assertIsNone(identifiers)
            self.assertEqual(obs[0], obs[1])

    def test_all_player_paths(self):
        r = self.story["results"]
        self.assertEqual(set(r), set(routes(3)))
        self.assertEqual(self.story["stages"], [18, 102, 678, 2435])
        self.assertEqual(len(self.pages), 12 + 144 + 1728 + 1728)
        self.assertEqual(sum(t["informed"] == 6 for t in r.values()), 402)
        self.assertEqual([g["lights"] for g in GOALS], [4, 6, 7])
        self.assertTrue(all(x > 0 for x in report(r)["wins"]))
        self.assertEqual(len(self.day["actions"]), 3233)
        for key in ("bdD", "abc", "fca", "AAA", "fFf"):
            self.assertEqual(play(key, book=self.story)["result"], r[key])

    def test_both_sides_of_every_rewind_are_covered(self):
        for key, refs in self.pages.items():
            self.assertEqual(len(refs), 6)
            if key.endswith("!"):
                self.assertIn(key[:-1], self.pages)
                continue
            for n in range(6):
                other = key[:-1] + key[-1].swapcase()
                if IDS[n] != key[-1].lower():
                    self.assertEqual(refs[n], self.pages[other][n])

    def test_all_opening_chats(self):
        look = verify_chats(self.talk, self.story)
        self.assertEqual(len(look), 157)
        self.assertEqual(len(self.talk["lines"]), 266)
        self.assertEqual(set(look), set(self.day["morning"]))
        for r, keys in look.items():
            for i, k in enumerate(keys):
                pos = self.day["morning"][r][i]
                self.assertEqual(self.talk["lines"][k], self.day["conversations"][pos])

    def test_every_night_policy(self):
        self.assertEqual(verify_night(self.night), 1440)
        self.assertEqual(len(self.quay["starts"]), 1728)
        for r, (bitset, lights, votes) in self.quay["starts"].items():
            end = self.story["results"][r]
            self.assertEqual(
                (bin(bitset).count("1"), lights, votes),
                (end["informed"], end["lights"], end["votes"]),
            )

    def test_csv_matches_each_ledger(self):
        expected = table(self.story)
        self.assertEqual(expected, OUTCOMES.read_text(encoding="utf-8"))
        rows = list(csv.DictReader(io.StringIO(expected)))
        self.assertEqual(len(rows), 1728)
        for row in rows:
            end = self.story["results"][row["route"]]
            self.assertEqual(int(row["mist_votes"]), row["ballots_a_to_f"].count("C"))
            self.assertEqual(int(row["lanterns"]), end["lights"])

    def test_frozen_offline_demos(self):
        with patch("http.client.HTTPSConnection") as network:
            for filename, ctx in [("index.html", self.day), ("night.html", self.quay)]:
                a = (ROOT / filename).read_text(encoding="utf-8")
                self.assertEqual(a, pack(ctx, night=filename == "night.html"))
                self.assertIn("connect-src 'none'", a)
                for needle in (
                    "@@DATA@@",
                    "<script src=",
                    "DEVELOPMENT VIEW",
                    "TEMPORARY POLICIES",
                    "Pending ballot",
                    "layout test.",
                    "api.openai.com",
                    "OPENAI_API_KEY",
                ):
                    self.assertNotIn(needle, a)
                record = json.loads(
                    a.split('id="records" type="application/json">', 1)[1].split(
                        "</script>", 1
                    )[0]
                )
                self.assertEqual(
                    record["meta"]["id"],
                    digest(self.story if filename == "index.html" else self.night),
                )
            network.assert_not_called()

    def test_escaped_html(self):
        self.assertNotIn(
            "<script>injected</script>", pack({"sample": "</script><script>injected</script>"})
        )


if __name__ == "__main__":
    unittest.main()
