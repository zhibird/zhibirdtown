"""Inject canned model replies to exercise the MLX runner without loading weights."""

from __future__ import annotations

import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from claimtown.protocol import dump, load
from zhibirdtown.harbor import start, validate
from zhibirdtown.live import run_info
from zhibirdtown.live_page import render
from zhibirdtown.local import Batch, LocalTown, canonical, main, starting_record, syntax
from zhibirdtown.session import note, replay


def reply(i, **options):
    row = dict(
        site=i,
        job="rest",
        item="-",
        target="-",
        to="-",
        say="",
        en="",
        act="坐下歇一会儿",
        action="Sits down to rest.",
        diary="一会儿回家。",
        bond="-",
        delta=0,
    )
    row.update(options)
    return json.dumps(row, ensure_ascii=False)


class Fake:
    def __init__(self):
        self.inputs = []

    def generate(self, requests, seed, attempt):
        self.inputs.append(requests)
        return {i: reply(i) for i in requests}


class LocalRun(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.out = Path(directory.name) / "story.json"

    def session(self, batch):
        s = LocalTown(self.out, batch)
        self.addCleanup(s.close)
        return s

    def test_new_session_and_private_note(self):
        dump(self.out, starting_record(None, None))
        batch = Fake()
        s = self.session(batch)
        self.assertEqual(s.world, start())
        self.assertEqual(run_info(s)["kind"], "mlx")
        self.assertFalse(batch.inputs)
        s.step(note("f", "还有热牛奶吗？"))
        self.assertEqual(len(batch.inputs), 1)
        for i, p in batch.inputs[0].items():
            self.assertEqual("热牛奶" in p[1]["content"], i == "f")
            self.assertEqual("visitor" in syntax(start(), i, note("f", "嗯嗯")), i == "f")
        info = run_info(s)
        self.assertEqual(info["usd"], 0)
        self.assertEqual(info["requests"], 6)
        self.assertEqual(replay(load(self.out)), s.world)
        self.assertIn('"kind":"mlx"', render(s.record, online=info))

    def test_invalid_reply_keeps_the_five_other_moves(self):
        class Drop(Fake):
            def generate(self, requests, seed, attempt):
                if attempt:
                    raise RuntimeError("no device")
                return {**super().generate(requests, seed, attempt), "c": "bad json"}

        dump(self.out, starting_record(None, None))
        first = self.session(Drop())
        with self.assertRaises(RuntimeError):
            first.step()
        self.assertEqual(first.world["tick"], 0)
        self.assertFalse(load(self.out)["turns"])
        next_batch = Fake()
        second = self.session(next_batch)
        second.step()
        self.assertEqual(set(next_batch.inputs[0]), {"c"})
        self.assertEqual(len(load(self.out)["turns"]), 1)

    def test_accept_codes_and_ignore_unused_fields(self):
        x = canonical(
            reply(
                "a",
                site="Pier",
                job="travel",
                item="bulb",
                bond="Kit",
                to="-",
                say="没寄出的信",
                en="Unsent",
            )
        )
        self.assertEqual(
            (x["site"], x["job"], x["item"], x["bond"], x["say"]), ("d", "do", "-", "-", "")
        )
        self.assertEqual(validate(start(), "a", x), x)
        y = canonical(reply("a", site="茶馆", job="give", item="cards", target="皮普"))
        self.assertEqual(y["target"], "f")
        self.assertEqual(y["site"], "f")
        with self.assertRaises(ValueError):
            validate(start(), "a", canonical(reply("a", job="give", target="b", item="film")))
        with self.assertRaises(ValueError):
            validate(start(), "a", canonical(reply("a", to="visitor", say="你好", en="Hi")))
        with self.assertRaises(ValueError):
            canonical("[]")

    def test_separate_inference_after_public_state(self):
        seed = starting_record("first", 90)
        dump(self.out, seed)
        s = self.session(Fake())
        self.assertEqual(run_info(s)["when"], [4, "07:00"])
        s.step()
        self.assertEqual(s.record["turns"][:90], seed["turns"])
        self.assertTrue(all(t["visitor"] is None for t in s.record["turns"]))
        self.assertEqual(s.world["tick"], 91)

    def test_fork_at_the_last_complete_api_turn(self):
        seed = starting_record("morning", 506)
        dump(self.out, seed)
        batch = Fake()
        town = self.session(batch)
        self.assertEqual(run_info(town)["when"], [15, "17:00"])
        self.assertEqual(run_info(town)["requests"], 0)
        self.assertFalse(batch.inputs)
        for p in town.world["people"].values():
            self.assertEqual(len(p["journal"]), 506)
            self.assertEqual(len(p["history"]), 506)
        self.assertIn("tape", town.world["people"]["b"]["bag"])
        self.assertIn("你想再听一遍", town.world["people"]["e"]["mail"][0]["text"])
        town.step()
        self.assertEqual(len(batch.inputs), 1)
        self.assertEqual(town.record["turns"][:506], seed["turns"])
        self.assertEqual(town.world["tick"], 507)
        self.assertEqual(run_info(town)["usd"], 0)
        self.assertEqual(town.world, replay(load(self.out)))

    def test_cli_ignores_api_key_and_preserves_a_local_save(self):
        folder = self.out.parent / "weights"
        folder.mkdir()
        dump(folder / "config.json", {"model_type": "local-test"})
        flags = ["local", "--mlx", str(folder), "--out", str(self.out), "--turns", "1"]
        bot = Fake()
        with (
            patch.object(Batch, "generate", side_effect=bot.generate),
            patch(
                "http.client.HTTPSConnection", side_effect=AssertionError("unexpected network")
            ) as net,
            patch.dict("os.environ", {"OPENAI_API_KEY": "test-only-dummy"}),
            patch("os.umask"),
            contextlib.redirect_stdout(io.StringIO()),
            contextlib.redirect_stderr(io.StringIO()),
        ):
            for opts in ([], ["--resume"]):
                with patch("sys.argv", flags + opts):
                    main()
            old = self.out.read_bytes()
            self.assertEqual(len(load(self.out)["turns"]), 2)
            self.assertNotIn(b"test-only-dummy", old)
            for opts in (
                [],
                ["--after", "2"],
                ["--allow-api"],
                ["--resume", "--scene", "first"],
            ):
                with patch("sys.argv", flags + opts), self.assertRaises(SystemExit):
                    main()
            self.assertEqual(old, self.out.read_bytes())
            net.assert_not_called()

    def test_unknown_paths_and_overlong_forks(self):
        with self.assertRaises(FileNotFoundError):
            Batch(self.out.parent / "missing")
        with self.assertRaises(ValueError):
            Batch(self.out.parent)
        with self.assertRaises(ValueError):
            starting_record("movie", 72)
        with self.assertRaises(ValueError):
            starting_record(None, 1)
        with self.assertRaises(ValueError):
            starting_record("first", -1)
        self.assertNotIn("town", syntax(start("quiet"), "c"))
        self.assertIn("town", syntax(start("harbor"), "c"))
