"""Agentic trajectory evaluation -- the key differentiator of rag-eval."""

from __future__ import annotations

from dataclasses import dataclass

from rag_eval.dataset import RetrievalStep
from rag_eval.judge import GeminiJudge


@dataclass
class TrajectoryMetrics:
    """Quantitative summary of a multi-step retrieval trace."""

    retrieval_efficiency: float
    query_diversity: float
    convergence_score: float
    unnecessary_retrievals: int
    total_steps: int


def evaluate_trajectory(
    judge: GeminiJudge,
    question: str,
    trace: list[RetrievalStep],
) -> TrajectoryMetrics:
    """Evaluate a multi-step retrieval trace for efficiency and quality.

    Sends the full trace to the judge model and asks it to assess four
    dimensions:

    * **Retrieval efficiency** -- did the agent find useful information
      without excessive calls?
    * **Query diversity** -- were the queries varied enough to cover the
      information need, or did the agent repeat itself?
    * **Convergence** -- did successive steps move toward answering the
      question, or did the agent wander?
    * **Unnecessary retrievals** -- how many steps contributed nothing to
      the final answer?
    """
    if not trace:
        return TrajectoryMetrics(
            retrieval_efficiency=1.0,
            query_diversity=1.0,
            convergence_score=1.0,
            unnecessary_retrievals=0,
            total_steps=0,
        )

    trace_text = _format_trace(trace)

    prompt = (
        "You are an expert evaluator of agentic RAG systems.  Analyze the "
        "retrieval trace below and rate the agent's behavior.\n\n"
        f"Original question:\n{question}\n\n"
        f"Retrieval trace:\n{trace_text}\n\n"
        "Return a JSON object with exactly these keys:\n"
        "  - \"retrieval_efficiency\": float 0-1 (1 = every step was useful)\n"
        "  - \"query_diversity\": float 0-1 (1 = queries were maximally diverse)\n"
        "  - \"convergence_score\": float 0-1 (1 = agent steadily converged on the answer)\n"
        "  - \"unnecessary_retrievals\": int (number of steps that added no value)\n"
    )

    result = judge.judge(prompt)

    return TrajectoryMetrics(
        retrieval_efficiency=_clamp(result.get("retrieval_efficiency", 0.0)),
        query_diversity=_clamp(result.get("query_diversity", 0.0)),
        convergence_score=_clamp(result.get("convergence_score", 0.0)),
        unnecessary_retrievals=int(result.get("unnecessary_retrievals", 0)),
        total_steps=len(trace),
    )


def _format_trace(trace: list[RetrievalStep]) -> str:
    """Render the trace as numbered steps for the judge prompt."""
    parts: list[str] = []
    for i, step in enumerate(trace, 1):
        results_preview = "; ".join(r[:120] for r in step.results[:5])
        scores_str = ", ".join(f"{s:.3f}" for s in step.scores) if step.scores else "n/a"
        parts.append(
            f"Step {i}:\n"
            f"  Query: {step.query}\n"
            f"  Results ({len(step.results)}): {results_preview}\n"
            f"  Scores: {scores_str}\n"
            f"  Latency: {step.latency_ms:.1f} ms"
        )
    return "\n\n".join(parts)


def _clamp(value: float) -> float:
    """Clamp a value to [0, 1] and round to four decimal places."""
    return round(max(0.0, min(1.0, float(value))), 4)
