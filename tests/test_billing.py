"""Exercise token pricing and stop behavior with offline Responses fixtures."""

from __future__ import annotations

import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from claimtown import billing
from claimtown.protocol import dump, load
from claimtown.providers import OpenAI
from zhibirdtown.live import Meter

MODEL = "gpt-6.1-terra"
TEXT = [{"role": "user", "content": "一小段虚构游戏对白"}]


def usage(inputs=12000, outputs=200, reads=4000, short=3000, long=4000):
    return {
        "input_tokens": inputs,
        "output_tokens": outputs,
        "input_tokens_details": {
            "cached_tokens": reads,
            "cache_write_tokens": short + long,
            "cache_write_tokens_details": {"ttl_30m_tokens": short, "ttl_12h_tokens": long},
        },
    }


class Pricing(unittest.TestCase):
    def test_receipt_mixed_lifetimes_and_reads(self):
        usd, counts = billing.charge(MODEL, usage())
        self.assertEqual(
            counts,
            {
                "plain": 1000,
                "reads": 4000,
                "write30m": 3000,
                "write12h": 4000,
                "upper_bound": False,
            },
        )
        self.assertAlmostEqual(
            usd, (1000 + 4000 * 0.05 + 3000 * 1.25 + 4000 * 2.5 + 200 * 5) / 1e6
        )
        for model, multiplier in [(MODEL, 1), ("gpt-6.2-sol", 2), ("gpt-6.3-astra", 8)]:
            with self.subTest(model=model):
                self.assertAlmostEqual(billing.charge(model, usage())[0], usd * multiplier)
                charge = billing.charge(model, usage(2000, 100, 0, 2000, 0))[0]
                self.assertAlmostEqual(charge, (0.0025 + 0.0005) * multiplier)

    def test_missing_lifetime_uses_the_higher_rate(self):
        x = usage()
        del x["input_tokens_details"]["cache_write_tokens_details"]
        usd, details = billing.charge(MODEL, x)
        self.assertTrue(details["upper_bound"])
        self.assertEqual(details["write12h"], 7000)
        del x["input_tokens_details"]["cache_write_tokens"]
        higher, details = billing.charge(MODEL, x)
        self.assertGreater(higher, usd)
        self.assertEqual(details["write12h"], 8000)
        usd, details = billing.charge(MODEL, usage(2300, 113, 0, 0, 0))
        self.assertFalse(details["upper_bound"])
        self.assertEqual(details["plain"], 2300)
        self.assertAlmostEqual(usd, 0.002865)

    def test_malformed_or_overlapping_totals(self):
        for u in [
            None,
            {},
            usage(inputs=999),
            usage(outputs=-1),
            usage(short=True),
            usage(long=-1),
            {
                **usage(),
                "input_tokens_details": {
                    "cache_write_tokens": 23,
                    "cache_write_tokens_details": {"ttl_30m_tokens": 4, "ttl_12h_tokens": 11},
                },
            },
            {**usage(), "input_tokens_details": {"cached_tokens": None}},
        ]:
            with self.subTest(u=u), self.assertRaises(RuntimeError):
                billing.charge(MODEL, u)
        with self.assertRaises(ValueError):
            billing.reserve(
                MODEL, [{"role": "user", "content": [{"type": "input_text", "text": "hello"}]}]
            )

    def test_preflight_and_usage_preserve_the_budget(self):
        hold = billing.reserve(MODEL, TEXT)
        spent = 0.0025 + 100 * 5 / 1e6
        with (
            tempfile.TemporaryDirectory() as directory,
            patch.dict(os.environ, {"OPENAI_API_KEY": "mock-for-tests"}),
            patch("http.client.HTTPSConnection") as http,
        ):
            path = Path(directory) / "ledger.json"
            response = http.return_value.getresponse.return_value
            response.status = 200
            response.read.return_value = json.dumps(
                {
                    "status": "completed",
                    "usage": usage(2000, 100, 0, 2000, 0),
                    "output": [
                        {
                            "type": "message",
                            "content": [{"type": "output_text", "text": "hello"}],
                        }
                    ],
                }
            )
            # Under ordinary input pricing the next call would fit. Counting
            # the cache write stops it before opening a second connection.
            meter = Meter(path, hold + spent - 0.0002, MODEL)
            self.assertEqual(meter.complete(TEXT, 1), "hello")
            body = json.loads(http.return_value.request.call_args.args[2])
            self.assertEqual(body["prompt_cache_options"], {"mode": "explicit"})
            self.assertNotIn("prompt_cache_breakpoint", json.dumps(body))
            self.assertAlmostEqual(meter.spent(), spent)
            self.assertEqual(load(path)[0]["details"]["write30m"], 2000)
            self.assertNotIn("mock-for-tests", path.read_text())
            self.assertNotIn(TEXT[0]["content"], path.read_text())
            with self.assertRaises(RuntimeError):
                Meter(path, hold + spent - 0.0002, MODEL).complete(TEXT, 2)
            self.assertEqual(http.call_count, 1)

    def test_bad_metering_stops_further_network_calls(self):
        for code, stats in [
            (429, None),
            (200, None),
            (200, usage()),
            (200, usage(outputs=9999)),
        ]:
            with (
                self.subTest(code=code, stats=stats),
                tempfile.TemporaryDirectory() as d,
                patch.dict(os.environ, {"OPENAI_API_KEY": "mock-for-tests"}),
                patch("http.client.HTTPSConnection") as http,
            ):
                path = Path(d) / "ledger.json"
                response = http.return_value.getresponse.return_value
                response.status = code
                response.read.return_value = json.dumps(
                    {"status": "completed", "usage": stats, "output": []}
                )
                town = Meter(path, 2, MODEL)
                for _ in range(2):
                    with self.assertRaises(RuntimeError):
                        town.complete(TEXT, 1)
                self.assertEqual(http.call_count, 1)
                self.assertGreaterEqual(town.spent(), billing.reserve(MODEL, TEXT))
                self.assertEqual(load(path)[0]["state"], "uncertain")

    def test_pre_v2_save_is_accounted_for_without_mutation(self):
        with (
            tempfile.TemporaryDirectory() as d,
            patch.dict(os.environ, {"OPENAI_API_KEY": "mock-for-tests"}),
        ):
            path = Path(d) / "old.json"
            dump(
                path,
                [
                    {"state": "ok", "usd": 0.0025, "input": 2000, "output": 100},
                    {"state": "uncertain", "usd": 0.01},
                ],
            )
            raw = path.read_bytes()
            self.assertAlmostEqual(Meter(path, 2, MODEL).spent(), 0.003 + 0.0125)
            self.assertEqual(path.read_bytes(), raw)
            old = OpenAI(MODEL, 1)
            old.restore({"input": 2000, "output": 100, "calls": 1, "usdEstimate": 0.0025})
            self.assertAlmostEqual(old.spend, 0.003)
            new = OpenAI(MODEL, 1)
            new.restore(old.usage())
            self.assertEqual(new.spend, old.spend)

    def test_reservation_covers_all_inputs_and_maximum_output(self):
        for model in billing.RATES:
            text = [{"role": "user", "content": "茶馆的约定" * 200}]
            size = len(json.dumps(text, ensure_ascii=False).encode())
            hold = billing.reserve(model, text)
            self.assertGreaterEqual(hold, billing.cost(model, 0, 0, 0, size + 1024, 1600))
            with (
                patch.dict(os.environ, {"OPENAI_API_KEY": "mock-for-tests"}),
                patch("http.client.HTTPSConnection") as http,
            ):
                sample = OpenAI(model, hold - 0.0001)
                with self.assertRaises(RuntimeError):
                    sample.complete(text, 1)
                http.assert_not_called()
