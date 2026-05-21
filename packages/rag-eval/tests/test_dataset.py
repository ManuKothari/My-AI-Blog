"""Tests for rag_eval.dataset -- EvalCase, EvalDataset, RetrievalStep."""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

import pytest

from rag_eval.dataset import EvalCase, EvalDataset, RetrievalStep


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def _make_case(*, with_trace: bool = False, with_ref: bool = False) -> EvalCase:
    """Build a minimal EvalCase for testing."""
    trace = []
    if with_trace:
        trace = [
            RetrievalStep(
                query="what is RAG?",
                results=["RAG stands for Retrieval-Augmented Generation."],
                scores=[0.95],
                latency_ms=42.0,
            ),
            RetrievalStep(
                query="RAG architecture",
                results=["A typical RAG pipeline has a retriever and a generator."],
                scores=[0.88],
                latency_ms=37.5,
            ),
        ]
    return EvalCase(
        question="What is RAG?",
        generated_answer="RAG is Retrieval-Augmented Generation.",
        retrieved_context=["RAG stands for Retrieval-Augmented Generation."],
        reference_answer="RAG combines retrieval with generation." if with_ref else "",
        retrieval_trace=trace,
        metadata={"source": "test"},
    )


# ---------------------------------------------------------------------------
# EvalCase
# ---------------------------------------------------------------------------

class TestEvalCase:
    def test_creation_minimal(self) -> None:
        case = EvalCase(
            question="q",
            generated_answer="a",
            retrieved_context=["c"],
        )
        assert case.question == "q"
        assert case.reference_answer == ""
        assert case.retrieval_trace == []
        assert case.metadata == {}

    def test_creation_full(self) -> None:
        case = _make_case(with_trace=True, with_ref=True)
        assert len(case.retrieval_trace) == 2
        assert case.reference_answer != ""
        assert case.metadata == {"source": "test"}


# ---------------------------------------------------------------------------
# RetrievalStep
# ---------------------------------------------------------------------------

class TestRetrievalStep:
    def test_defaults(self) -> None:
        step = RetrievalStep(query="q", results=["r"])
        assert step.scores == []
        assert step.latency_ms == 0.0

    def test_with_scores(self) -> None:
        step = RetrievalStep(query="q", results=["a", "b"], scores=[0.9, 0.7], latency_ms=10.0)
        assert len(step.scores) == 2
        assert step.latency_ms == 10.0


# ---------------------------------------------------------------------------
# EvalDataset
# ---------------------------------------------------------------------------

class TestEvalDataset:
    def test_empty(self) -> None:
        ds = EvalDataset()
        assert len(ds) == 0
        assert list(ds) == []

    def test_len_and_iter(self) -> None:
        cases = [_make_case() for _ in range(3)]
        ds = EvalDataset(cases)
        assert len(ds) == 3
        assert list(ds) == cases

    def test_repr(self) -> None:
        ds = EvalDataset([_make_case()])
        assert "cases=1" in repr(ds)

    def test_summary_empty(self) -> None:
        ds = EvalDataset()
        s = ds.summary()
        assert s["total_cases"] == 0
        assert s["avg_context_chunks"] == 0.0

    def test_summary(self) -> None:
        ds = EvalDataset([
            _make_case(with_ref=True, with_trace=True),
            _make_case(with_ref=False, with_trace=False),
        ])
        s = ds.summary()
        assert s["total_cases"] == 2
        assert s["with_reference_answer"] == 1
        assert s["with_retrieval_trace"] == 1
        assert s["avg_context_chunks"] == 1.0

    def test_jsonl_roundtrip(self, tmp_path: Path) -> None:
        original = EvalDataset([
            _make_case(with_ref=True, with_trace=True),
            _make_case(with_ref=False, with_trace=False),
        ])
        jsonl_path = tmp_path / "test.jsonl"
        original.to_jsonl(jsonl_path)

        loaded = EvalDataset.from_jsonl(jsonl_path)
        assert len(loaded) == len(original)

        for orig, loaded_case in zip(original.cases, loaded.cases):
            assert orig.question == loaded_case.question
            assert orig.generated_answer == loaded_case.generated_answer
            assert orig.retrieved_context == loaded_case.retrieved_context
            assert orig.reference_answer == loaded_case.reference_answer
            assert orig.metadata == loaded_case.metadata
            assert len(orig.retrieval_trace) == len(loaded_case.retrieval_trace)

            for orig_step, loaded_step in zip(orig.retrieval_trace, loaded_case.retrieval_trace):
                assert orig_step.query == loaded_step.query
                assert orig_step.results == loaded_step.results
                assert orig_step.scores == loaded_step.scores
                assert orig_step.latency_ms == loaded_step.latency_ms

    def test_jsonl_file_format(self, tmp_path: Path) -> None:
        """Each line in the JSONL file must be valid JSON."""
        ds = EvalDataset([_make_case(), _make_case()])
        jsonl_path = tmp_path / "format.jsonl"
        ds.to_jsonl(jsonl_path)

        lines = jsonl_path.read_text().strip().split("\n")
        assert len(lines) == 2
        for line in lines:
            record = json.loads(line)
            assert "question" in record
            assert "generated_answer" in record
