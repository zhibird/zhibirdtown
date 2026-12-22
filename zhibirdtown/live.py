"""Run the town on loopback with fresh model decisions, or replay a local save."""

from __future__ import annotations

import argparse
import json
import math
import os
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from claimtown import billing
from claimtown.protocol import digest, dump, load, require
from claimtown.providers import OpenAI

from .demo import FOLLOW, TAKES, load_run, prefix_label
from .harbor import SEEDS, clock
from .live_page import FORKS, MAX_TURNS, render, view
from .session import Session, note, play, replay

MODEL = "gpt-6.3-astra"
API_MODELS = (MODEL, FOLLOW["morning"])


class Meter:
    """One reservation per request. A timeout keeps the full reservation."""

    def __init__(self, path, budget, model=MODEL, label=None):
        require(model in API_MODELS, "Unknown live model.")
        self.model = model
        self.name = label or model
        require(0 < budget <= 20, "Choose a total budget up to $20 per save.")
        self.path = Path(path)
        self.lock = threading.Lock()
        self.budget = budget
        self.stop = False
        self.entries = load(self.path) if self.path.is_file() else []

    def spent(self):
        return math.fsum(
            e["usd"]
            if e.get("pricing") == billing.VERSION
            else billing.legacy(self.model, e["usd"], e.get("input"), e.get("output"))
            for e in self.entries
        )

    def stats(self):
        with self.lock:
            return dict(
                usd=round(self.spent(), 6),
                cap=self.budget,
                requests=len(self.entries),
                stopped=self.stop,
            )

    def complete(self, messages, seed):
        hold = billing.reserve(self.model, messages, 28000)
        client = OpenAI(self.model, hold)
        with self.lock:
            if self.stop or self.spent() + hold > self.budget:
                self.stop = True
                raise RuntimeError("Budget reached.")
            row = dict(usd=hold, state="held", model=self.model, pricing=billing.VERSION)
            self.entries.append(row)
            dump(self.path, self.entries)
        try:
            answer = client.complete(messages, seed)
            require(0 < client.spend <= hold, "unexpected usage")
        except BaseException:
            with self.lock:
                self.stop = True
                row["state"] = "uncertain"
                row["usd"] = max(hold, getattr(client, "spend", hold))
                dump(self.path, self.entries)
            raise
        with self.lock:
            row.update(
                state="ok",
                usd=client.spend,
                input=client.inputs,
                output=client.outputs,
                details=getattr(client, "breakdown", {}),
            )
            dump(self.path, self.entries)
        return answer


def run_info(session):
    day, t, _ = clock(session.world["tick"])
    return {**session.provider.stats(), "when": [day + 1, t]}


def server_for(session):
    """Serve one save. Do not expose any path on disk. The token is per process."""
    token = secrets.token_urlsafe(24)
    lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def setup(self):
            super().setup()
            self.connection.settimeout(12)

        def log_message(self, *args):
            pass

        def send(self, code, obj):
            html = isinstance(obj, str)
            text = obj if html else json.dumps(obj, ensure_ascii=False)
            body = text.encode("utf8")
            self.send_response(code)
            self.send_header(
                "Content-Type",
                ("text/html" if html else "application/json") + "; charset=utf-8",
            )
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def local(self):
            return self.headers.get("Host") == self.server.address

        def do_GET(self):
            if self.path != "/" or not self.local():
                return self.send(404, {})
            self.server.seen = time.monotonic()
            with lock:
                page = render(session.record, online={"token": token, **run_info(session)})
            return self.send(200, page)

        def do_POST(self):
            if not (
                self.local()
                and self.path == "/turn"
                and self.headers.get("Origin") == "http://" + self.server.address
                and self.headers.get("Content-Type") == "application/json"
                and not self.headers.get("Transfer-Encoding")
                and secrets.compare_digest(
                    self.headers.get("X-Town", "").encode(), token.encode()
                )
            ):
                return self.send(403, {})
            try:
                length = int(self.headers.get("Content-Length", "0"))
                require(1 <= length <= 2048, "wrong body size")
                q = json.loads(self.rfile.read(length).decode("utf8"))
                require(
                    isinstance(q, dict) and set(q) == {"tick", "to", "text"}, "wrong fields"
                )
                require(type(q["tick"]) is int and isinstance(q["text"], str), "bad fields")
                visitor = note(q["to"], q["text"]) if q["text"] else None
            except (ValueError, TypeError, OSError):
                return self.send(400, {"error": "input"})
            if not lock.acquire(blocking=False):
                return self.send(409, {"error": "busy"})
            try:
                self.server.seen = time.monotonic()
                if q["tick"] != session.world["tick"]:
                    return self.send(409, {"error": "stale"})
                if run_info(session)["stopped"]:
                    return self.send(402, {"error": "stop"})
                if session.world["tick"] >= MAX_TURNS:
                    return self.send(409, {"error": "end"})
                try:
                    turn = session.step(visitor)
                except (RuntimeError, ValueError, OSError, TimeoutError, KeyError) as e:
                    print("Stopped:", type(e).__name__, flush=True)
                    return self.send(503, {"error": "paused", "stats": run_info(session)})
                payload = {"frame": view(session.world, turn), "stats": run_info(session)}
                self.server.seen = time.monotonic()
                return self.send(200, payload)
            finally:
                lock.release()

    class TownServer(ThreadingHTTPServer):
        daemon_threads = False

        def handle_error(self, request, client_address):
            print(
                "Client disconnected. Reopen the game to check the last saved turn.", flush=True
            )

    srv = TownServer(("127.0.0.1", 0), Handler)
    srv.address = "127.0.0.1:" + str(srv.server_port)
    srv.seen = time.monotonic()
    return srv


def serve(session, launch=False, idle=1800):
    with server_for(session) as srv:
        url = "http://" + srv.address + "/"
        print("Open", url, "· Ctrl+C to stop. Idle timeout", idle // 60, "min", flush=True)
        if launch:
            import webbrowser

            webbrowser.open(url)
        srv.timeout = 1
        try:
            while time.monotonic() - srv.seen < idle:
                srv.handle_request()
        except KeyboardInterrupt:
            pass


def main():
    os.umask(0o077)
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=Path("runs/harbor.json"))
    ap.add_argument("--scenario", choices=tuple(SEEDS), default="harbor")
    ap.add_argument("--budget", type=float)
    ap.add_argument("--allow-api", action="store_true")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--model", choices=API_MODELS, help="Model for new decisions.")
    ap.add_argument(
        "--scene", choices=(*FORKS, "morning"), help="Start with a public API recording."
    )
    ap.add_argument("--after", type=int, help="Keep this many turns of the recording.")
    ap.add_argument("--turns", type=int, default=0)
    ap.add_argument("--open", action="store_true")
    ap.add_argument("--replay", type=Path)
    ap.add_argument("--html", type=Path)
    a = ap.parse_args()
    if a.replay:
        if (
            a.allow_api
            or a.scene
            or a.model
            or a.after is not None
            or a.turns
            or not a.html
            or a.html.suffix != ".html"
            or a.html.exists()
        ):
            ap.error("Use --replay SAVE --html NEW_FILE.html.")
        r = load(a.replay)
        replay(r)
        a.html.parent.mkdir(parents=True, exist_ok=True)
        a.html.write_text(render(r), encoding="utf8")
        return
    if not (a.allow_api and a.budget and 0 < a.budget <= 20 and 0 <= a.turns <= MAX_TURNS):
        ap.error(
            "Live play needs --allow-api and --budget in USD. For a free replay open live.html."
        )
    if not os.environ.get("OPENAI_API_KEY"):
        ap.error("Set OPENAI_API_KEY in your shell.")
    seed = None
    model = a.model or FOLLOW.get(a.scene, MODEL)
    label = model
    if a.scene:
        takes = load(TAKES)
        if (
            a.resume
            or a.scenario != "harbor"
            or a.after is None
            or a.scene not in takes
            or not 0 <= a.after <= takes[a.scene]["n"]
        ):
            ap.error("Use --scene NAME --after NUMBER with a new save.")
        if a.after + max(1, a.turns) > MAX_TURNS:
            ap.error("Choose an earlier turn.")
        seed = load_run(a.scene)
        seed["turns"] = seed["turns"][: a.after]
        prefix = prefix_label(a.scene, a.after)
        if a.after and prefix != model:
            label = f"{prefix} · through {a.after} → {model}"
        seed["model"] = label
        replay(seed)
    elif a.after is not None:
        ap.error("--after needs --scene")
    path = a.out
    if path.suffix != ".json":
        ap.error("Choose a .json save in runs/.")
    temp = path.with_suffix(".partial")
    if (path.exists() or temp.exists()) and not a.resume:
        ap.error("Use --resume or choose a new save.")
    temp.mkdir(parents=True, exist_ok=True)
    marker = temp / "game.json"
    if a.resume:
        if not marker.is_file():
            ap.error("Missing receipt for --resume.")
        receipt = load(marker)
        saved = receipt.get("model", MODEL)
        require(
            saved in API_MODELS and a.model in (None, saved),
            "Use the original model for this save.",
        )
        model = saved
        label = receipt.get("label", model)
        require(
            receipt["id"] == digest([a.scenario, label, str(path.resolve())]),
            "wrong save or scenario",
        )
    else:
        expected = digest([a.scenario, label, str(path.resolve())])
        dump(marker, dict(id=expected, model=model, label=label))
    handle = (temp / "running.lock").open("a+b")
    try:
        if os.name == "posix":
            import fcntl

            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        elif os.name == "nt":
            import msvcrt

            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        actor = Meter(temp / "usage.json", a.budget, model, label)
        if seed is not None:
            require(not path.exists(), "choose a new save")
            dump(path, seed)
        session = Session(actor, path, a.scenario)
        if a.turns:
            require(session.world["tick"] + a.turns <= MAX_TURNS, "too many turns")
            play(session, a.turns)
        else:
            serve(session, a.open)
        print(actor.stats())
    finally:
        handle.close()


if __name__ == "__main__":
    main()
