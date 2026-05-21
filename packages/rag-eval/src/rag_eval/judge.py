"""LLM-as-judge wrapper with cost and latency instrumentation."""

from __future__ import annotations

import json
import time
from dataclasses import dataclass, field

from google import genai
from google.genai import types


# Pricing per 1M tokens (USD) as of 2025-05.
_PRICING: dict[str, dict[str, float]] = {
    "gemini-2.5-pro": {"input": 1.25, "output": 10.00},
    "gemini-2.5-flash": {"input": 0.15, "output": 0.60},
}


@dataclass
class JudgeStats:
    """Accumulated cost and usage statistics for a judge session."""

    total_calls: int = 0
    total_prompt_tokens: int = 0
    total_completion_tokens: int = 0
    total_latency_ms: float = 0.0
    total_cost_usd: float = 0.0
    per_call: list[dict] = field(default_factory=list)

    def to_dict(self) -> dict:
        """Serialize stats to a plain dictionary."""
        return {
            "total_calls": self.total_calls,
            "total_prompt_tokens": self.total_prompt_tokens,
            "total_completion_tokens": self.total_completion_tokens,
            "total_latency_ms": round(self.total_latency_ms, 2),
            "total_cost_usd": round(self.total_cost_usd, 6),
        }


class GeminiJudge:
    """Structured-output judge backed by Google Gemini.

    Wraps ``google.genai.Client`` and returns parsed JSON from every call.
    Each invocation records token counts, latency, and estimated cost so
    callers can audit evaluation overhead.
    """

    def __init__(
        self,
        model: str = "gemini-2.5-flash",
        *,
        api_key: str | None = None,
    ) -> None:
        self.model = model
        self._client = genai.Client(api_key=api_key)
        self._pricing = _PRICING.get(model, _PRICING["gemini-2.5-flash"])
        self.stats = JudgeStats()

    def judge(self, prompt: str) -> dict:
        """Send *prompt* to the model and return the parsed JSON response.

        The model is instructed to reply with ``application/json``, so the
        raw text is always valid JSON.  Token usage, latency, and cost are
        recorded in ``self.stats``.
        """
        start = time.perf_counter()
        response = self._client.models.generate_content(
            model=self.model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        latency_ms = (time.perf_counter() - start) * 1000

        prompt_tokens = response.usage_metadata.prompt_token_count or 0
        completion_tokens = response.usage_metadata.candidates_token_count or 0

        cost = (
            prompt_tokens * self._pricing["input"] / 1_000_000
            + completion_tokens * self._pricing["output"] / 1_000_000
        )

        call_record = {
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "latency_ms": round(latency_ms, 2),
            "cost_usd": round(cost, 6),
        }

        self.stats.total_calls += 1
        self.stats.total_prompt_tokens += prompt_tokens
        self.stats.total_completion_tokens += completion_tokens
        self.stats.total_latency_ms += latency_ms
        self.stats.total_cost_usd += cost
        self.stats.per_call.append(call_record)

        return json.loads(response.text)

    def reset_stats(self) -> None:
        """Clear accumulated statistics."""
        self.stats = JudgeStats()
