# rag-eval

Evaluate RAG pipelines with LLM-as-judge scoring, agentic trajectory analysis, and full cost tracking.

## Install

```bash
pip install rag-eval

# Development
pip install -e ".[dev]"
```

## Quick start

```python
from rag_eval import EvalCase, GeminiJudge, evaluate_pipeline

cases = [
    EvalCase(
        question="What is RAG?",
        generated_answer="RAG combines retrieval with generation.",
        retrieved_context=[
            "RAG stands for Retrieval-Augmented Generation.",
            "It fetches documents before generating answers.",
        ],
        reference_answer="RAG augments LLMs with retrieved documents.",
    ),
]

judge = GeminiJudge(model="gemini-2.5-flash")
result = evaluate_pipeline(cases, judge)

print(f"Faithfulness:      {result.faithfulness:.2%}")
print(f"Answer Relevance:  {result.answer_relevance:.2%}")
print(f"Context Precision: {result.context_precision:.2%}")
print(f"Context Recall:    {result.context_recall:.2%}")
print(f"Judge cost:        ${result.judge_stats['total_cost_usd']:.4f}")
```

## Why rag-eval?

| Capability | rag-eval | RAGAS | TruLens | DeepEval |
|---|---|---|---|---|
| Faithfulness / groundedness | Yes | Yes | Yes | Yes |
| Answer relevance | Yes | Yes | Yes | Yes |
| Context precision & recall | Yes | Yes | Partial | Yes |
| **Agentic trajectory eval** | **Yes** | No | No | No |
| **Per-call cost tracking** | **Yes** | No | No | No |
| **Gemini-native judging** | **Yes** | No | No | No |
| A/B comparison (planned) | Planned | No | Partial | No |
| JSONL dataset I/O | Yes | Yes | No | Yes |
| Zero framework lock-in | Yes | LangChain optional | TruLens required | No |

## Core concepts

### Metrics

- **`evaluate_faithfulness`** -- decomposes the generated answer into atomic claims and verifies each against the retrieved context.
- **`evaluate_answer_relevance`** -- scores how well the answer addresses the original question.
- **`evaluate_context_precision`** -- judges the relevance of each retrieved chunk and computes position-weighted average precision.
- **`evaluate_context_recall`** -- checks whether each statement in the reference answer is attributable to the retrieved context.

### Trajectory evaluation

The distinguishing feature. Given a multi-step retrieval trace (list of `RetrievalStep`), `evaluate_trajectory` scores:

- **Retrieval efficiency** -- were retrieval calls productive or wasteful?
- **Query diversity** -- did the agent explore the information space or repeat itself?
- **Convergence** -- did successive steps move toward the answer?
- **Unnecessary retrievals** -- count of steps that contributed nothing.

### Cost tracking

Every `GeminiJudge` call records prompt tokens, completion tokens, latency, and estimated USD cost. Access cumulative stats via `judge.stats.to_dict()`.

## API reference

### Data structures

| Class | Module | Purpose |
|---|---|---|
| `RetrievalStep` | `rag_eval.dataset` | One step in a multi-hop retrieval trace |
| `EvalCase` | `rag_eval.dataset` | A single evaluation example |
| `EvalDataset` | `rag_eval.dataset` | Collection of cases with JSONL I/O |
| `GeminiJudge` | `rag_eval.judge` | Instrumented Gemini judge client |
| `JudgeStats` | `rag_eval.judge` | Accumulated cost / usage stats |
| `TrajectoryMetrics` | `rag_eval.trajectory` | Trajectory evaluation scores |
| `EvalResult` | `rag_eval.runner` | Aggregated pipeline results |

### Functions

| Function | Module | Returns |
|---|---|---|
| `evaluate_faithfulness(judge, answer, context)` | `rag_eval.metrics` | `dict` |
| `evaluate_answer_relevance(judge, question, answer)` | `rag_eval.metrics` | `dict` |
| `evaluate_context_precision(judge, question, chunks)` | `rag_eval.metrics` | `dict` |
| `evaluate_context_recall(judge, reference, chunks)` | `rag_eval.metrics` | `dict` |
| `evaluate_trajectory(judge, question, trace)` | `rag_eval.trajectory` | `TrajectoryMetrics` |
| `evaluate_pipeline(cases, judge)` | `rag_eval.runner` | `EvalResult` |

## References

- Shahul Es et al. "RAGAS: Automated Evaluation of Retrieval Augmented Generation." arXiv:2309.15217 (2023).
- Saad-Falcon et al. "ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems." arXiv:2311.09476 (2023).
- Zheng et al. "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena." NeurIPS 2023.

## License

Apache-2.0
