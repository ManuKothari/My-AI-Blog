"""Quick-start example: evaluate a small RAG pipeline with rag-eval.

Usage:
    export GEMINI_API_KEY="your-key"
    python quickstart.py
"""

from __future__ import annotations

from rag_eval import (
    EvalCase,
    GeminiJudge,
    RetrievalStep,
    evaluate_pipeline,
)


def main() -> None:
    """Run evaluation on three hardcoded RAG cases and print results."""
    cases = [
        EvalCase(
            question="What is retrieval-augmented generation?",
            generated_answer=(
                "Retrieval-augmented generation (RAG) is a technique that combines "
                "a retrieval system with a language model.  The retriever fetches "
                "relevant documents, and the generator produces an answer conditioned "
                "on both the query and the retrieved context."
            ),
            retrieved_context=[
                "RAG combines information retrieval with text generation to produce "
                "grounded answers.",
                "In a RAG pipeline, a retriever selects relevant passages from a "
                "corpus before the generator synthesizes a response.",
            ],
            reference_answer=(
                "RAG is an approach that augments LLM generation with retrieved "
                "documents to improve factual accuracy."
            ),
            retrieval_trace=[
                RetrievalStep(
                    query="retrieval augmented generation definition",
                    results=["RAG combines information retrieval with text generation."],
                    scores=[0.94],
                    latency_ms=35.0,
                ),
                RetrievalStep(
                    query="RAG pipeline architecture",
                    results=["A retriever selects relevant passages from a corpus."],
                    scores=[0.89],
                    latency_ms=28.0,
                ),
            ],
        ),
        EvalCase(
            question="How does chunking affect RAG quality?",
            generated_answer=(
                "Chunk size directly impacts retrieval precision.  Smaller chunks "
                "yield more focused matches but may lose broader context.  Larger "
                "chunks preserve context at the cost of noise."
            ),
            retrieved_context=[
                "Chunk size is a critical hyperparameter in RAG pipelines.",
                "Smaller chunks improve precision; larger chunks preserve context.",
                "Overlapping chunks can mitigate boundary-loss issues.",
            ],
            reference_answer=(
                "Chunking strategy affects both retrieval recall and answer "
                "coherence.  Optimal chunk sizes depend on the domain and model."
            ),
        ),
        EvalCase(
            question="What embedding models work best for RAG?",
            generated_answer=(
                "Recent benchmarks show that Gemini Embedding and OpenAI "
                "text-embedding-3-large are top performers for retrieval tasks."
            ),
            retrieved_context=[
                "Gemini Embedding achieves state-of-the-art results on MTEB.",
                "text-embedding-3-large offers strong multilingual retrieval.",
            ],
        ),
    ]

    # Create a judge and run the evaluation.
    judge = GeminiJudge(model="gemini-2.5-flash")
    result = evaluate_pipeline(cases, judge)

    # Print results.
    print("=== RAG Pipeline Evaluation ===")
    faith = result.faithfulness
    relevance = result.answer_relevance
    precision = result.context_precision
    recall = result.context_recall
    print(f"  Faithfulness:       {faith:.2%}")
    print(f"  Answer Relevance:   {relevance:.2%}")
    print(f"  Context Precision:  {precision:.2%}")
    print(f"  Context Recall:     {recall:.2%}")

    if result.trajectory:
        print()
        print("--- Trajectory Analysis ---")
        t = result.trajectory
        print(f"  Retrieval Efficiency: {t.retrieval_efficiency:.2%}")
        print(f"  Query Diversity:      {t.query_diversity:.2%}")
        print(f"  Convergence Score:    {t.convergence_score:.2%}")
        print(f"  Unnecessary Steps:    {t.unnecessary_retrievals}")

    print()
    print("--- Judge Cost ---")
    stats = result.judge_stats
    total_calls = stats["total_calls"]
    total_tokens = stats["total_prompt_tokens"] + stats["total_completion_tokens"]
    cost = stats["total_cost_usd"]
    latency = stats["total_latency_ms"]
    print(f"  Total calls:   {total_calls}")
    print(f"  Total tokens:  {total_tokens}")
    print(f"  Total cost:    ${cost:.4f}")
    print(f"  Total latency: {latency:.0f} ms")


if __name__ == "__main__":
    main()
