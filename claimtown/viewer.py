"""Produce a standalone replay with no third-party scripts or network calls."""

import html
import json
from pathlib import Path

from .protocol import audit, digest

WEB = Path(__file__).resolve().parent.parent / "web"


def build_html(run, notes=None):
    audit(run)
    payload = json.dumps(
        {"run": run, "notes": notes or {}, "hash": digest(run)},
        ensure_ascii=False,
        separators=(",", ":"),
    )
    # User-supplied strings must never close a JSON script element.
    payload = payload.replace("<", r"\u003c").replace(">", r"\u003e").replace("&", r"\u0026")
    shell = (WEB / "index.in").read_text(encoding="utf-8")
    return (
        shell.replace("@@LOCALE@@", "zh-CN" if run["case"]["locale"] == "zh" else "en")
        .replace("@@STYLE@@", (WEB / "viewer.css").read_text(encoding="utf-8"))
        .replace("@@ART@@", (WEB / "island.js").read_text(encoding="utf-8"))
        .replace("@@APP@@", (WEB / "viewer.js").read_text(encoding="utf-8"))
        .replace("@@TITLE@@", html.escape(run["case"]["title"]))
        .replace("@@RUN@@", payload)
    )
