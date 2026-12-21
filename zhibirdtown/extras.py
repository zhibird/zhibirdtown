"""Build public dialogue or live policies with restartable, per-observation checkpoints."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claimtown.protocol import digest, dump, load, require

from .interviews import VERSION as CHAT
from .interviews import chat_prompt, doors, parse_chat, verify_chats
from .night import VERSION as QUAY
from .night import night_prompt, parse_night, situations, verify_night
from .story import CASE


def extra_book(mode, provider, cache, book=None, workers=1, reporter=print):
    if mode == "interviews":
        require(book is not None, "need the first two days of the edition")
        views, _ = doors(book)
        build, parse, version, field = chat_prompt, parse_chat, CHAT, "lines"
        repair = "Give the three fields fact, people and night with arrays of English and Chinese. Name a permitted contact in the English people line. No numbers or greetings."
    elif mode == "night":
        views = {code: code for code in situations()}
        build, parse, version, field = night_prompt, parse_night, QUAY, "policies"
        repair = "Six fields only, use one permitted job, target and mood, avoid numbers. Job tell requires a vote for a boat. Do not choose an unavailable action."
    else:
        raise ValueError("unknown expansion")
    require(1 <= workers <= 8, "bad worker count")
    directory = Path(cache) / mode
    directory.mkdir(exist_ok=True, parents=True)

    def generate(pair):
        key, view = pair
        path = directory / (key + ".json")
        request = build(view)
        fingerprint = digest([provider.name, version, request])
        if path.exists():
            res = load(path)
            require(res["hash"] == fingerprint, "stale policy cache")
            return key, parse(res["answer"], view), res["attempts"]
        for attempt in range(1, 6):
            answer = provider.complete(request, int(fingerprint[:8], 16))
            try:
                safe = parse(answer, view)
            except (ValueError, TypeError) as exc:
                if attempt == 5:
                    raise RuntimeError(f"bad action {key[:9]} after five attempts") from exc
                request = build(view)
                request[1]["content"] += "\nReturn only a JSON object. " + repair
                continue
            dump(path, dict(hash=fingerprint, answer=safe, attempts=attempt))
            return key, safe, attempt
        raise RuntimeError("no action")

    rows, counts = {}, {}
    tasks = list(views.items())
    reporter(f"{mode}: {len(tasks)} observations")
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for n in range(0, len(tasks), workers * 3):
            for key, answer, attempts in pool.map(generate, tasks[n : n + workers * 3]):
                rows[key] = answer
                counts[key] = attempts
            if n % (workers * 15) == 0 or len(rows) == len(tasks):
                reporter(f"{mode}: {len(rows)}/{len(tasks)} complete")
    out = {
        "format": version,
        "case": digest(CASE),
        "model": provider.name,
        field: rows,
        "attempts": counts,
    }
    if mode == "interviews":
        verify_chats(out, book)
    else:
        verify_night(out)
    return out
