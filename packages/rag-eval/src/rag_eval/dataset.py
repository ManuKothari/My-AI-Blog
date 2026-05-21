"""Data structures for RAG evaluation cases and datasets."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator


@dataclass
class RetrievalStep:
    """A single step in a multi-hop retrieval trace."""

    query: str
    results: list[str]
    scores: list[float] = field(default_factory=list)
    latency_ms: float = 0.0


@dataclass
class EvalCase:
    """One evaluation example pairing a question with its RAG outputs."""

    question: str
    generated_answer: str
    retrieved_context: list[str]
    reference_answer: str = ""
    retrieval_trace: list[RetrievalStep] = field(default_factory=list)
    metadata: dict = field(default_factory=dict)


class EvalDataset:
    """An ordered collection of :class:`EvalCase` instances with JSONL I/O."""

    def __init__(self, cases: list[EvalCase] | None = None) -> None:
        self.cases: list[EvalCase] = cases or []

    # -- persistence ---------------------------------------------------------

    def to_jsonl(self, path: str | Path) -> None:
        """Serialize the dataset to a JSONL file."""
        path = Path(path)
        with path.open("w", encoding="utf-8") as fh:
            for case in self.cases:
                record = {
                    "question": case.question,
                    "generated_answer": case.generated_answer,
                    "retrieved_context": case.retrieved_context,
                    "reference_answer": case.reference_answer,
                    "retrieval_trace": [
                        {
                            "query": step.query,
                            "results": step.results,
                            "scores": step.scores,
                            "latency_ms": step.latency_ms,
                        }
                        for step in case.retrieval_trace
                    ],
                    "metadata": case.metadata,
                }
                fh.write(json.dumps(record, ensure_ascii=False) + "\n")

    @classmethod
    def from_jsonl(cls, path: str | Path) -> EvalDataset:
        """Load a dataset from a JSONL file."""
        path = Path(path)
        cases: list[EvalCase] = []
        with path.open("r", encoding="utf-8") as fh:
            for line in fh:
                raw = json.loads(line)
                trace = [
                    RetrievalStep(
                        query=step["query"],
                        results=step["results"],
                        scores=step.get("scores", []),
                        latency_ms=step.get("latency_ms", 0.0),
                    )
                    for step in raw.get("retrieval_trace", [])
                ]
                cases.append(
                    EvalCase(
                        question=raw["question"],
                        generated_answer=raw["generated_answer"],
                        retrieved_context=raw["retrieved_context"],
                        reference_answer=raw.get("reference_answer", ""),
                        retrieval_trace=trace,
                        metadata=raw.get("metadata", {}),
                    )
                )
        return cls(cases)

    # -- introspection -------------------------------------------------------

    def summary(self) -> dict:
        """Return a summary of the dataset contents."""
        has_reference = sum(1 for c in self.cases if c.reference_answer)
        has_trace = sum(1 for c in self.cases if c.retrieval_trace)
        avg_context = (
            sum(len(c.retrieved_context) for c in self.cases) / len(self.cases)
            if self.cases
            else 0.0
        )
        return {
            "total_cases": len(self.cases),
            "with_reference_answer": has_reference,
            "with_retrieval_trace": has_trace,
            "avg_context_chunks": round(avg_context, 2),
        }

    # -- dunder helpers ------------------------------------------------------

    def __len__(self) -> int:
        return len(self.cases)

    def __iter__(self) -> Iterator[EvalCase]:
        return iter(self.cases)

    def __repr__(self) -> str:
        return f"EvalDataset(cases={len(self.cases)})"
