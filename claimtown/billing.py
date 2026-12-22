"""Cost accounting for the short, text-only requests used by this town.

Standard rates checked 2026-12-22. See the pricing and prompt-caching links in
docs/LIVE.md before switching models or request settings.
"""

from __future__ import annotations

import json

# USD per million ordinary input and output tokens. Each of these three models
# charges 5% of ordinary input for cache reads. Do not extend by analogy.
RATES = {"gpt-6.2-sol": (2, 10), "gpt-6.3-astra": (8, 40), "gpt-6.1-terra": (1, 5)}
OUTPUT_LIMIT = 1600
VERSION = 2


def count(n):
    if type(n) is not int or n < 0:
        raise RuntimeError("Inconsistent token usage. Stopping.")
    return n


def cost(model, plain, reads, short_writes, long_writes, output):
    """Read, write and ordinary input are disjoint. Use integer twentieths."""
    rate_in, rate_out = RATES[model]
    total = (
        20 * count(plain) + count(reads) + 25 * count(short_writes) + 50 * count(long_writes)
    )
    return (rate_in * total + 20 * rate_out * count(output)) / 20_000_000


def reserve(model, messages, byte_limit=58000):
    """Allow for text overhead, the highest write price and the whole output."""
    if not 1 <= len(messages) <= 8 or not all(
        isinstance(m, dict)
        and set(m) == {"role", "content"}
        and m["role"] in ("system", "user", "developer", "assistant")
        and isinstance(m["content"], str)
        for m in messages
    ):
        raise ValueError("This meter accepts plain text messages only.")
    size = len(json.dumps(messages, ensure_ascii=False).encode("utf8"))
    if size > byte_limit:
        raise ValueError("One conversation is too long.")
    return cost(model, 0, 0, 0, size + 1024, OUTPUT_LIMIT)


def charge(model, usage):
    """Return an estimate and the counts used for it, never a prompt or key."""
    if not isinstance(usage, dict):
        raise RuntimeError("Missing usage. Stopping.")
    total = count(usage.get("input_tokens"))
    output = count(usage.get("output_tokens"))
    d = usage.get("input_tokens_details", {})
    if not total or not isinstance(d, dict):
        raise RuntimeError("Missing input details. Stopping.")
    reads = count(d.get("cached_tokens", 0))
    split = d.get("cache_write_tokens_details")
    upper_bound = False
    if split is not None:
        if not isinstance(split, dict):
            raise RuntimeError("Malformed cache usage. Stopping.")
        w30 = count(split.get("ttl_30m_tokens"))
        w12 = count(split.get("ttl_12h_tokens"))
        if count(d.get("cache_write_tokens", w30 + w12)) != w30 + w12:
            raise RuntimeError("Cache write counts do not add up. Stopping.")
    elif "cache_write_tokens" in d:
        # An older receipt with writes but no lifetime data gets the higher rate.
        w30, w12 = 0, count(d["cache_write_tokens"])
        upper_bound = bool(w12)
    elif total >= 1024:
        # A missing breakdown is not evidence of zero writes.
        w30, w12 = 0, count(total - reads)
        upper_bound = bool(w12)
    else:
        w30, w12 = 0, 0
    plain = count(total - reads - w30 - w12)
    return cost(model, plain, reads, w30, w12, output), dict(
        plain=plain, reads=reads, write30m=w30, write12h=w12, upper_bound=upper_bound
    )


def legacy(model, usd, inputs, outputs):
    """Allow for default 30-minute writes in pre-v2 local receipts."""
    if inputs is None or outputs is None:
        return usd * 1.25
    ordinary = cost(model, inputs, 0, 0, 0, outputs)
    writes = cost(model, 0, 0, inputs, 0, outputs)
    return max(usd, writes + max(0, usd - ordinary) * 1.25)
