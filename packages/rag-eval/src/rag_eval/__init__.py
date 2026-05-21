"""rag-eval: Evaluate RAG pipelines with agentic trajectory analysis and cost tracking."""

from __future__ import annotations

from rag_eval.dataset import EvalCase, EvalDataset, RetrievalStep
from rag_eval.judge import GeminiJudge
from rag_eval.metrics import (
    evaluate_answer_relevance,
    evaluate_context_precision,
    evaluate_context_recall,
    evaluate_faithfulness,
)
from rag_eval.runner import EvalResult, evaluate_pipeline
from rag_eval.trajectory import TrajectoryMetrics, evaluate_trajectory

__version__ = "0.1.0"

__all__ = [
    "EvalCase",
    "EvalDataset",
    "EvalResult",
    "GeminiJudge",
    "RetrievalStep",
    "TrajectoryMetrics",
    "evaluate_answer_relevance",
    "evaluate_context_precision",
    "evaluate_context_recall",
    "evaluate_faithfulness",
    "evaluate_pipeline",
    "evaluate_trajectory",
]
