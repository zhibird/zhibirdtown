"""Offline tests of mail, movement, persistence, the budget and the demo."""

from __future__ import annotations

import http.client
import json
import re
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

from claimtown.protocol import digest, load
from zhibirdtown.harbor import IDS, clock, messages, settle, start, validate, visible
from zhibirdtown.live import Meter, main, server_for
from zhibirdtown.live_page import ARCHIVE, ENCORE, NOTE, ROOT, frames, recording, render
from zhibirdtown.session import Session, note, replay


def proposal(**kw):
    return dict(
        dict(
            site="f",
            job="do",
            target="-",
            item="-",
            to="-",
            say="",
            en="",
            act="擦桌子",
            action="Wiping a table",
            diary="还要擦窗子。",
            bond="-",
            delta=0,
        ),
        **kw,
    )


def set_it(**kw):
    return {k: kw.get(k, proposal(site=k)) for k in IDS}


class Actor:
    name = "test"

    def __init__(self):
        self.calls = []

    def complete(self, msg, seed):
        self.calls.append(msg)
        return proposal()


class Turns(unittest.TestCase):
    def test_hearing_depends_on_shared_destination(self):
        s = start()
        r, e = settle(
            s,
            set_it(
                a=proposal(to="here", say="水开啦。", en="Water's boiling."),
                f=proposal(site="a"),
                e=proposal(site="f"),
            ),
        )
        self.assertEqual(e[0]["heard"], ["e"])
        self.assertEqual(visible(s, "e")["inbox"], [])
        self.assertEqual(visible(r, "e")["inbox"][0]["text"], "水开啦。")
        self.assertEqual(visible(r, "f")["inbox"], [])
        self.assertEqual(visible(r, "f")["where"], "a")
        self.assertEqual(visible(r, "f")["with_me"], [])
        self.assertEqual(s, start())

    def test_private_note_and_memory(self):
        s = start()
        written = note("d", "明早八点带上你的口琴。")
        for i in IDS:
            msg = messages(s, i, written)
            self.assertEqual("明早八点" in msg[1]["content"], i == "d")
        s, _ = settle(
            s,
            set_it(
                d=proposal(site="d", to="b", say="明早八点带杯子。", en="Bring a cup at eight.")
            ),
            written,
        )
        self.assertEqual(s["people"]["b"]["mail"][0]["text"], "明早八点带杯子。")
        self.assertNotIn("带上你的口琴", str(visible(s, "b")))
        self.assertNotIn("带杯子", str(visible(s, "a")))
        for _ in range(17):
            s, _ = settle(s, {k: proposal(site=k, job="rest") for k in IDS})
        self.assertEqual(clock(s["tick"])[1], "07:00")
        self.assertIn("带杯子", messages(s, "b")[1]["content"])
        self.assertNotIn("带杯子", messages(s, "a")[1]["content"])
        self.assertNotIn("带上你的口琴", messages(s, "b")[1]["content"])
        self.assertEqual(s["ground"]["d"], ["kite"])

    def test_gift_can_miss(self):
        s = start()
        v = proposal(job="give", item="bulb", target="e", site="a")
        r, events = settle(s, set_it(f=v))
        self.assertFalse(events[5]["ok"])
        self.assertIn("bulb", r["people"]["f"]["bag"])
        self.assertNotIn("bulb", r["people"]["e"]["bag"])
        r, e = settle(s, set_it(f=v, e=proposal(site="a")))
        self.assertTrue(e[5]["ok"])
        self.assertIn("bulb", r["people"]["e"]["bag"])
        self.assertNotIn("bulb", r["people"]["f"]["bag"])
        self.assertFalse(visible(r, "e")["projector"]["bulb_installed"])

    def test_projector_and_audience(self):
        s = start()
        s, e = settle(s, set_it(e=proposal(job="fit", site="e")))
        self.assertEqual(e[4]["reason"], "no_bulb")
        s, e = settle(s, set_it(f=proposal(job="give", item="bulb", target="e", site="e")))
        s, e = settle(s, set_it(e=proposal(job="fit", site="e")))
        self.assertTrue(s["fitted"])
        self.assertNotIn("bulb", s["people"]["e"]["bag"])
        self.assertIsNone(visible(s, "b")["projector"])
        s, e = settle(s, set_it(e=proposal(job="give", site="c", item="machine", target="c")))
        self.assertTrue(visible(s, "c")["projector"]["can_show"])
        s, e = settle(s, set_it(b=proposal(site="c"), c=proposal(job="show", site="c")))
        self.assertTrue(e[2]["ok"])
        self.assertEqual(s["shows"][0]["audience"], ["b", "c"])
        self.assertEqual(s["attended"]["c"], s["shows"])
        self.assertFalse(s["attended"]["a"])

    def test_even_rumors_need_equipment(self):
        r, e = settle(
            start(),
            set_it(
                b=proposal(
                    site="b", job="show", to="town", say="开场啦。", en="The film is on."
                )
            ),
        )
        self.assertEqual(len(r["shows"]), 0)
        self.assertIn("machine", e[1]["missing"])
        self.assertEqual(visible(r, "c")["board"][0]["text"], "开场啦。")
        _, e = settle(start("rain"), set_it(b=proposal(site="a", job="show")))
        self.assertEqual(e[1]["reason"], "rain")
        with self.assertRaises(ValueError):
            settle(start("quiet"), set_it(b=proposal(to="town", say="早。", en="Hi.")))

    def test_one_pickup_no_duplicate(self):
        s, _ = settle(start(), set_it(a=proposal(job="put", item="cards")))
        s, e = settle(
            s,
            set_it(b=proposal(job="take", item="cards"), c=proposal(job="take", item="cards")),
        )
        self.assertEqual(sum(x["ok"] for x in e if x["job"] == "take"), 1)
        self.assertFalse(s["ground"]["f"])

    def test_zero_energy_and_bad_outputs(self):
        s = start()
        vals = [
            dict(site="z"),
            dict(job="give", item="film", target="f"),
            dict(to="a"),
            dict(delta=1),
            dict(to="visitor", say="某人", en="Someone"),
            dict(delta=True, bond="d"),
            dict(act="<b>"),
        ]
        for val in vals:
            with self.assertRaises(ValueError):
                validate(s, "a", proposal(**val))
        s["people"]["a"]["energy"] = 0
        with self.assertRaises(ValueError):
            validate(s, "a", proposal())
        s, _ = settle(s, set_it(a=proposal(job="rest")))
        self.assertEqual(s["people"]["a"]["energy"], 4)
        for value in ("", "a" * 130, "<b>", "a\nb"):
            with self.assertRaises(ValueError):
                note("c", value)

    def test_consequences_wait_for_next_decision(self):
        class Probe(Actor):
            def complete(self, msg, seed):
                self.calls.append(msg)
                if "You are Mina" in msg[0]["content"]:
                    return proposal(site="a", to="b", say="鞋在楼上。", en="Shoes upstairs.")
                return proposal()

        with tempfile.TemporaryDirectory() as d:
            actor = Probe()
            out = Path(d) / "save.json"
            sess = Session(actor, out)
            sess.step()
            self.assertEqual(len(actor.calls), 6)
            self.assertFalse(any("鞋在楼上" in m[1]["content"] for m in actor.calls))
            sess.step()
            self.assertTrue(
                any(
                    "鞋在楼上" in m[1]["content"] and "You are Kit" in m[0]["content"]
                    for m in actor.calls
                )
            )
            self.assertEqual(Session(actor, out).world, sess.world)
            self.assertEqual(len(actor.calls), 12)

    def test_incomplete_turn_does_not_commit_or_resample(self):
        class Partial(Actor):
            def complete(self, msg, seed):
                if "You are Kit" in msg[0]["content"]:
                    raise RuntimeError("offline")
                return super().complete(msg, seed)

        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "save.json"
            s = Session(Partial(), out)
            with self.assertRaises(RuntimeError):
                s.step()
            self.assertFalse(out.exists())
            self.assertEqual(s.world["tick"], 0)
            completed = len(list(out.with_suffix(".partial").glob("*.json")))
            self.assertTrue(0 < completed < 6)
            agent = Actor()
            s = Session(agent, out)
            s.step()
            self.assertEqual(6 - completed, len(agent.calls))
            self.assertEqual(s.world["tick"], 1)


class CostAndWeb(unittest.TestCase):
    def test_reservations_survive_network_failure(self):
        class Provider:
            rates = {"gpt-6.3-astra": (8, 40)}

            def __init__(self, *args):
                pass

            def complete(self, *args):
                raise OSError("timeout")

        with tempfile.TemporaryDirectory() as d, patch("zhibirdtown.live.OpenAI", Provider):
            out = Path(d) / "usage.json"
            m = Meter(out, 1)
            with self.assertRaises(OSError):
                m.complete(messages(start(), "a"), 0)
            self.assertEqual(m.entries[0]["state"], "uncertain")
            self.assertGreater(m.stats()["usd"], 0)
            self.assertEqual(m.stats()["usd"], Meter(out, 1).stats()["usd"])
            with self.assertRaises(RuntimeError):
                m.complete(messages(start(), "a"), 0)

    def test_concurrent_budget(self):
        class Provider:
            rates = {"gpt-6.3-astra": (8, 40)}

            def __init__(self, name, budget):
                self.spend = budget
                self.inputs = 500
                self.outputs = 80

            def complete(self, *args):
                return proposal()

        with tempfile.TemporaryDirectory() as d, patch("zhibirdtown.live.OpenAI", Provider):
            m = Meter(Path(d) / "usage.json", 0.28)
            with ThreadPoolExecutor(6) as pool:
                requests = [pool.submit(m.complete, messages(start(), i), 0) for i in IDS]
                winners = sum(not x.exception() for x in requests)
            self.assertTrue(0 < winners < 6)
            self.assertLessEqual(m.spent(), 0.28)

    def test_browser_requests(self):
        class Demo(Actor):
            def stats(self):
                return dict(stopped=False, cap=2, usd=0)

        with tempfile.TemporaryDirectory() as d:
            s = Session(Demo(), Path(d) / "test.json")
            try:
                server = server_for(s)
            except PermissionError:
                self.skipTest("No loopback allowed in this sandbox.")
            with server:
                loop = threading.Thread(target=server.serve_forever, daemon=True)
                loop.start()
                try:

                    def contact(method, path, query=None, addr=None, token=""):
                        h = http.client.HTTPConnection(*server.server_address, timeout=4)
                        headers = {
                            "Content-Type": "application/json",
                            "Origin": "http://" + server.address,
                            "X-Town": token,
                        }
                        if addr:
                            headers["Origin"] = addr
                        h.request(method, path, body=json.dumps(query), headers=headers)
                        res = h.getresponse()
                        out = res.read().decode()
                        h.close()
                        return res.status, out

                    # The setup guide names the variable. Its value must never reach HTML.
                    with patch.dict(
                        "os.environ", {"OPENAI_API_KEY": "dummy-for-separation-test"}
                    ):
                        code, page = contact("GET", "/")
                    self.assertEqual(code, 200)
                    self.assertFalse("dummy-for-separation-test" in page)
                    self.assertFalse("Authorization: Bearer" in page)
                    self.assertIn("connect-src 'self'", page)
                    payload = json.loads(
                        re.search(
                            r'<script type="application/json" id="town">(.*?)</script>', page
                        )[1]
                    )
                    token = payload["api"]["token"]
                    event = dict(tick=0, to="a", text="今晚来不来？")
                    self.assertEqual(contact("GET", "/turn")[0], 404)
                    self.assertEqual(contact("POST", "/turn", event)[0], 403)
                    self.assertEqual(
                        contact("POST", "/turn", event, addr="null", token=token)[0], 403
                    )
                    self.assertEqual(
                        contact("POST", "/turn", dict(event, text="x" * 150), token=token)[0],
                        400,
                    )
                    self.assertFalse(s.provider.calls)
                    self.assertEqual(contact("POST", "/turn", event, token=token)[0], 200)
                    self.assertEqual(contact("POST", "/turn", event, token=token)[0], 409)
                    self.assertEqual(len(s.provider.calls), 6)
                    self.assertEqual(replay(s.record), s.world)
                    with self.assertRaises(ValueError):
                        render(s.record, public=True)
                    self.assertIn("connect-src 'none'", render(s.record))
                finally:
                    server.shutdown()
                    loop.join(2)

    def test_forks_and_screening(self):
        original = recording("first")
        clue = recording("note")
        repair = recording("lamp")
        encore = recording("movie")
        self.assertEqual(original["turns"][:18], clue["turns"][:18])
        self.assertEqual(clue["turns"][:29], repair["turns"][:29])
        self.assertEqual(recording("movie", 63), recording("note", 63))
        for run in (original, clue, repair):
            self.assertEqual(len(run["turns"]), 90)
            self.assertEqual(replay(run)["shows"], [])
        self.assertEqual(len(encore["turns"]), 71)
        self.assertEqual(encore["turns"][63]["visitor"], ENCORE)
        install = encore["turns"][64]["events"][2]
        self.assertEqual((install["who"], install["job"], install["ok"]), ("c", "fit", True))
        self.assertEqual(encore["turns"][65]["events"][1]["heard"], ["c"])
        self.assertEqual(
            replay(encore)["shows"],
            [dict(tick=66, site="c", audience=["b", "c"], operator="c", day=3, time="13:00")],
        )
        with self.assertRaises(ValueError):
            recording("movie", 72)
        with self.assertRaises(ValueError):
            recording("note", -1)
        for idx in (18, 63):
            changed = recording("movie")
            changed["turns"][idx]["visitor"]["text"] = "我还没想好。"
            with self.assertRaisesRegex(ValueError, "private session"):
                frames(changed, public=True, example="movie")

    def test_starting_at_a_saved_scene_costs_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            save = Path(d) / "screening.json"
            flags = ["live", "--allow-api", "--budget", "3", "--out", str(save)]
            scene = ["--scene", "note", "--after", "63"]
            with (
                patch("zhibirdtown.live.OpenAI") as provider,
                patch.dict("os.environ", {"OPENAI_API_KEY": "dummy-for-test"}),
                patch("zhibirdtown.live.os.umask"),
                patch("zhibirdtown.live.serve") as serve_game,
                patch("builtins.print"),
            ):
                for extra in (scene, ["--resume"]):
                    with patch("sys.argv", flags + extra):
                        main()
                    sess = serve_game.call_args.args[0]
                    self.assertEqual(sess.world["tick"], 63)
                    self.assertEqual(sess.provider.stats()["requests"], 0)
                    self.assertEqual(load(save), recording("note", 63))
                provider.assert_not_called()
                self.assertEqual(serve_game.call_count, 2)
                html = Path(d) / "replay.html"
                with patch("sys.argv", ["live", "--replay", str(save), "--html", str(html)]):
                    main()
                self.assertIn("connect-src 'none'", html.read_text(encoding="utf8"))
                self.assertNotIn("dummy-for-test", html.read_text(encoding="utf8"))

    def test_same_model_and_history_after_resume(self):
        with tempfile.TemporaryDirectory() as d:
            save = Path(d) / "continuation.json"
            flags = ["live", "--allow-api", "--budget", "1", "--out", str(save)]
            with (
                patch("zhibirdtown.live.OpenAI") as provider,
                patch.dict("os.environ", {"OPENAI_API_KEY": "dummy-for-test"}),
                patch("zhibirdtown.live.os.umask"),
                patch("zhibirdtown.live.serve") as serve_game,
                patch("builtins.print"),
            ):
                for extra in (["--scene", "morning", "--after", "98"], ["--resume"]):
                    with patch("sys.argv", flags + extra):
                        main()
                    town = serve_game.call_args.args[0]
                    self.assertEqual(town.world["tick"], 98)
                    self.assertEqual(town.provider.model, "gpt-6.1-terra")
                    self.assertEqual(town.record["turns"][:90], recording("first")["turns"])
                    self.assertIn("gpt-6.1-terra (91–98)", town.record["model"])
                    self.assertTrue(town.record["model"].endswith("→ gpt-6.1-terra"))
                    self.assertEqual(town.provider.stats()["requests"], 0)
                with (
                    patch("sys.argv", flags + ["--resume", "--model", "gpt-6.3-astra"]),
                    self.assertRaises(ValueError),
                ):
                    main()
                provider.assert_not_called()

    def test_budget_uses_live_model_only(self):
        with tempfile.TemporaryDirectory() as d:
            ledger = Path(d) / "usage.json"
            with (
                patch("zhibirdtown.live.OpenAI.complete", side_effect=OSError("offline")),
                patch.dict("os.environ", {"OPENAI_API_KEY": "dummy-for-test"}),
            ):
                meter = Meter(ledger, 0.03, "gpt-6.1-terra", "recorded opening → gpt-6.1-terra")
                with self.assertRaises(OSError):
                    meter.complete(messages(start(), "a"), 0)
                self.assertEqual(meter.entries[0]["state"], "uncertain")
                self.assertLess(meter.entries[0]["usd"], 0.03)
                self.assertEqual(Meter(ledger, 0.03, "gpt-6.1-terra").spent(), meter.spent())

    def test_static_archive(self):
        r = load(ARCHIVE)
        public = r["first"]
        static = (ROOT / "live.html").read_text(encoding="utf8")
        self.assertEqual(static, render(public, public=True, extras=r["extras"]))
        self.assertIn("connect-src 'none'", static)
        self.assertNotIn("OPENAI_API_KEY=", static)
        self.assertEqual(len(public["turns"]), 90)
        self.assertEqual(len(frames(public, public=True)), 91)
        self.assertEqual(r["extras"]["note"][0]["visitor"], NOTE)
        self.assertEqual(r["extras"]["lamp"][0]["choices"]["e"]["job"], "fit")
        self.assertTrue(r["extras"]["lamp"][0]["events"][4]["ok"])
        tampered = load(ARCHIVE)["first"]
        tampered["turns"][0]["events"][0]["ok"] = False
        with self.assertRaises(ValueError):
            replay(tampered)
        self.assertEqual(digest(public), digest(load(ARCHIVE)["first"]))
