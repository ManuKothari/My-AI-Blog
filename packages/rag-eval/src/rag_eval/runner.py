"""Pipeline runner that orchestrates all metrics across a dataset."""

from __future__ import annotations

from dataclasses import dataclass, field

from rag_eval.dataset import EvalCase
from rag_eval.judge import GeminiJudge
from rag_eval.metrics import (
    evaluate_answer_relevance,
    evaluate_context_precision,
    evaluate_context_recall,
    evaluate_faithfulness,
)
from rag_eval.trajectory import TrajectoryMetrics, evaluate_trajectory


@dataclass
class EvalResult:
    """Aggregated evaluation results for an entire pipeline run."""

    faithfulness: float
    answer_relevance: float
    context_precision: float
    context_recall: float
    trajectory: TrajectoryMetrics | None
    judge_stats: dict
    per_case: list[dict] = field(default_factory=list)


def evaluate_pipeline(
    cases: list[EvalCase],
    judge: GeminiJudge,
) -> EvalResult:
    """Run every metric on each case and return aggregated results.

    For each :class:`EvalCase` the runner computes faithfulness, answer
    relevance, context precision, and (when a reference answer exists)
    context recall.  If the case includes a retrieval trace, trajectory
    metrics are also evaluated.  All scores are averaged across cases.
    """
    per_case: list[dict] = []
    faith_scores: list[float] = []
    relevance_scores: list[float] = []
    precision_scores: list[float] = []
    recall_scores: list[float] = []
    trajectory_results: list[TrajectoryMetrics] = []

    for case in cases:
        case_result: dict = {"question": case.question}

        # Faithfulness
        faith = evaluate_faithfulness(judge, case.generated_answer, case.retrieved_context)
        case_result["faithfulness"] = faith
        faith_scores.append(faith["score"])

        # Answer relevance
        relevance = evaluate_answer_relevance(judge, case.question, case.generated_answer)
        case_result["answer_relevance"] = relevance
        relevance_scores.append(relevance["score"])

        # Context precision
        precision = evaluate_context_precision(judge, case.question, case.retrieved_context)
        case_result["context_precision"] = precision
        precision_scores.append(precision["score"])

        # Context recall (requires reference answer)
        if case.reference_answer:
            recall = evaluate_context_recall(
                judge, case.reference_answer, case.retrieved_context
            )
            case_result["context_recall"] = recall
            recall_scores.append(recall["score"])

        # Trajectory (requires retrieval trace)
        if case.retrieval_trace:
            traj = evaluate_trajectory(judge, case.question, case.retrieval_trace)
            case_result["trajectory"] = {
                "retrieval_efficiency": traj.retrieval_efficiency,
                "query_diversity": traj.query_diversity,
                "convergence_score": traj.convergence_score,
                "unnecessary_retrievals": traj.unnecessary_retrievals,
                "total_steps": traj.total_steps,
            }
            trajectory_results.append(traj)

        per_case.append(case_result)

    # Aggregate trajectory if any cases had traces.
    agg_trajectory: TrajectoryMetrics | None = None
    if trajectory_results:
        agg_trajectory = TrajectoryMetrics(
            retrieval_efficiency=_mean([t.retrieval_efficiency for t in trajectory_results]),
            query_diversity=_mean([t.query_diversity for t in trajectory_results]),
            convergence_score=_mean([t.convergence_score for t in trajectory_results]),
            unnecessary_retrievals=sum(t.unnecessary_retrievals for t in trajectory_results),
            total_steps=sum(t.total_steps for t in trajectory_results),
        )

    return EvalResult(
        faithfulness=_mean(faith_scores),
        answer_relevance=_mean(relevance_scores),
        context_precision=_mean(precision_scores),
        context_recall=_mean(recall_scores),
        trajectory=agg_trajectory,
        judge_stats=judge.stats.to_dict(),
        per_case=per_case,
    )


def _mean(values: list[float]) -> float:
    """Compute the arithmetic mean, returning 0.0 for empty lists."""
    return round(sum(values) / len(values), 4) if values else 0.0
