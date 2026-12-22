"""Optional inference engines. The replay and verifier never load this module."""

import http.client
import json
import os
import ssl
from pathlib import Path

from . import billing


class Usage:
    def __init__(self):
        self.calls = 0
        self.inputs = 0
        self.outputs = 0
        self.spend = 0.0

    def usage(self):
        return dict(
            calls=self.calls,
            input=self.inputs,
            output=self.outputs,
            usdEstimate=round(self.spend, 8),
        )

    def restore(self, u):
        self.calls = u["calls"]
        self.inputs = u["input"]
        self.outputs = u["output"]
        self.spend = u["usdEstimate"]


class LocalMLX(Usage):
    """Run a downloaded text model from disk, no network lookup."""

    def __init__(self, path):
        super().__init__()
        path = Path(path).expanduser().resolve(strict=True)
        if not (path / "config.json").is_file():
            raise ValueError("expected a local MLX directory, not a model ID")
        os.environ["HF_HUB_OFFLINE"] = "1"
        os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
        os.environ["TOKENIZERS_PARALLELISM"] = "false"
        from importlib.metadata import version

        import mlx.core as mx
        from mlx_lm import load

        self.name = path.name + " · mlx-lm " + version("mlx-lm")
        self.model, self.tok = load(str(path), tokenizer_config={"trust_remote_code": False})
        self.mx = mx

    def complete(self, messages, seed):
        from mlx_lm import stream_generate
        from mlx_lm.sample_utils import make_sampler

        self.calls += 1
        self.mx.random.seed(seed)
        prompt = self.tok.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True, enable_thinking=False
        )
        tokens = self.tok.encode(prompt, add_special_tokens=False)
        chunks = []
        self.inputs += len(tokens)
        for chunk in stream_generate(
            self.model,
            self.tok,
            prompt=tokens,
            max_tokens=288,
            sampler=make_sampler(temp=0.53, top_p=0.90, top_k=32),
        ):
            chunks.append(chunk.text)
            self.outputs += 1
        return "".join(chunks)


class OpenAI(Usage):
    """Explicit opt-in, no retries by the HTTP client. Never record the credential."""

    rates = billing.RATES

    def __init__(self, model, budget):
        super().__init__()
        if not (0 < budget <= 20) or model not in self.rates:
            raise ValueError("invalid model or budget")
        if not os.getenv("OPENAI_API_KEY"):
            raise ValueError("set OPENAI_API_KEY locally")
        self.name = model
        self.budget = budget
        self.breakdown = {}
        self.stopped = False

    def usage(self):
        return {**super().usage(), "pricing": billing.VERSION}

    def restore(self, u):
        super().restore(u)
        if u.get("pricing") != billing.VERSION:
            self.spend = billing.legacy(self.name, self.spend, self.inputs, self.outputs)

    def complete(self, messages, seed):
        # Requests are independent. The service does not guarantee seeded sampling.
        reserve = billing.reserve(self.name, messages)
        if self.stopped or self.calls >= 140 or self.spend + reserve > self.budget:
            raise RuntimeError("local cost or request guard stopped the run")
        self.calls += 1
        before = self.spend
        self.spend += reserve
        self.stopped = True
        payload = json.dumps(
            dict(
                model=self.name,
                input=messages,
                max_output_tokens=billing.OUTPUT_LIMIT,
                # Each agent has a changing private view. With no explicit
                # breakpoints, this mode does not create implicit cache writes.
                prompt_cache_options={"mode": "explicit"},
                store=False,
                service_tier="default",
                **(
                    {"reasoning": {"effort": "low"}}
                    if self.name in ("gpt-6.3-astra", "gpt-6.1-terra")
                    else {}
                ),
                text={"format": {"type": "json_object"}},
            )
        ).encode()
        conn = http.client.HTTPSConnection(
            "api.openai.com", timeout=120, context=ssl.create_default_context()
        )
        try:
            conn.request(
                "POST",
                "/v1/responses",
                payload,
                {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + os.environ["OPENAI_API_KEY"],
                },
            )
            res = conn.getresponse()
            if res.status != 200:
                raise RuntimeError(f"OpenAI HTTP {res.status}; no automatic retry.")
            data = json.loads(res.read())
        finally:
            conn.close()
        u = data.get("usage")
        usd, parts = billing.charge(self.name, u)
        self.inputs += u["input_tokens"]
        self.outputs += u["output_tokens"]
        self.breakdown = parts
        if not 0 < usd <= reserve or u["output_tokens"] > billing.OUTPUT_LIMIT:
            self.spend = before + max(reserve, usd)
            raise RuntimeError("Usage exceeded the reservation. Stopping.")
        if data.get("status") != "completed":
            raise RuntimeError("incomplete response")
        result = "".join(
            c["text"]
            for item in data["output"]
            if item.get("type") == "message"
            for c in item.get("content", [])
            if c.get("type") == "output_text"
        )
        self.spend = round(before + usd, 8)
        self.stopped = False
        return result
