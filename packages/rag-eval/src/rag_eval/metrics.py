"""Core RAG evaluation metrics backed by LLM-as-judge."""

from __future__ import annotations

from rag_eval.judge import GeminiJudge


# ---------------------------------------------------------------------------
# Faithfulness
# ---------------------------------------------------------------------------

def evaluate_faithfulness(
    judge: GeminiJudge,
    answer: str,
    context: list[str],
) -> dict:
    """Decompose *answer* into atomic claims, then verify each against *context*.

    Returns a dict with ``score`` (0--1), ``total_claims``, and
    ``unsupported`` (list of claim strings not grounded in the context).
    """
    context_block = "\n---\n".join(context)

    decompose_prompt = (
        "Decompose the following answer into independent, atomic factual claims.\n"
        "Return a JSON object with a single key \"claims\" whose value is a list of strings.\n\n"
        f"Answer:\n{answer}"
    )
    claims_response = judge.judge(decompose_prompt)
    claims: list[str] = claims_response.get("claims", [])

    if not claims:
        return {"score": 1.0, "total_claims": 0, "unsupported": []}

    verify_prompt = (
        "You are a factual-grounding auditor.  For each claim below, decide whether "
        "it is supported by the provided context.  Return a JSON object with a single "
        "key \"verdicts\" containing a list of objects, each with keys \"claim\" (str) "
        "and \"supported\" (bool).\n\n"
        f"Context:\n{context_block}\n\n"
        f"Claims:\n{_numbered_list(claims)}"
    )
    verdicts_response = judge.judge(verify_prompt)
    verdicts: list[dict] = verdicts_response.get("verdicts", [])

    unsupported = [v["claim"] for v in verdicts if not v.get("supported", False)]
    score = 1.0 - len(unsupported) / len(claims) if claims else 1.0

    return {
        "score": round(score, 4),
        "total_claims": len(claims),
        "unsupported": unsupported,
    }


# ---------------------------------------------------------------------------
# Answer relevance
# ---------------------------------------------------------------------------

def evaluate_answer_relevance(
    judge: GeminiJudge,
    question: str,
    answer: str,
) -> dict:
    """Judge whether *answer* addresses *question* and identify missing aspects.

    Returns a dict with ``score`` (0--1), ``reasoning``, and ``missing_aspects``.
    """
    prompt = (
        "Rate how well the answer addresses the question on a scale from 0.0 to 1.0.\n"
        "Return a JSON object with keys:\n"
        "  - \"score\" (float between 0 and 1)\n"
        "  - \"reasoning\" (one-sentence explanation)\n"
        "  - \"missing_aspects\" (list of strings the answer fails to cover)\n\n"
        f"Question:\n{question}\n\n"
        f"Answer:\n{answer}"
    )
    result = judge.judge(prompt)
    return {
        "score": round(float(result.get("score", 0.0)), 4),
        "reasoning": result.get("reasoning", ""),
        "missing_aspects": result.get("missing_aspects", []),
    }


# ---------------------------------------------------------------------------
# Context precision
# ---------------------------------------------------------------------------

def evaluate_context_precision(
    judge: GeminiJudge,
    question: str,
    context_chunks: list[str],
) -> dict:
    """Judge the relevance of each context chunk and compute average precision.

    Returns a dict with ``score`` (0--1), ``relevant_chunks``, and
    ``total_chunks``.
    """
    if not context_chunks:
        return {"score": 0.0, "relevant_chunks": 0, "total_chunks": 0}

    prompt = (
        "For each numbered context chunk, decide if it is relevant to answering "
        "the question.  Return a JSON object with a single key \"relevance\" "
        "containing a list of booleans (true = relevant).\n\n"
        f"Question:\n{question}\n\n"
        f"Context chunks:\n{_numbered_list(context_chunks)}"
    )
    result = judge.judge(prompt)
    relevance: list[bool] = result.get("relevance", [])

    # Compute average precision (position-weighted).
    relevant_count = 0
    precision_sum = 0.0
    for idx, is_relevant in enumerate(relevance):
        if is_relevant:
            relevant_count += 1
            precision_sum += relevant_count / (idx + 1)

    avg_precision = precision_sum / relevant_count if relevant_count else 0.0

    return {
        "score": round(avg_precision, 4),
        "relevant_chunks": relevant_count,
        "total_chunks": len(context_chunks),
    }


# ---------------------------------------------------------------------------
# Context recall
# ---------------------------------------------------------------------------

def evaluate_context_recall(
    judge: GeminiJudge,
    reference_answer: str,
    context_chunks: list[str],
) -> dict:
    """Check whether each statement in *reference_answer* is attributable to *context_chunks*.

    Returns a dict with ``score`` (0--1), ``attributable``, ``total``, and
    ``missing`` (list of unattributed statements).
    """
    context_block = "\n---\n".join(context_chunks)

    decompose_prompt = (
        "Decompose the following reference answer into independent factual statements.\n"
        "Return a JSON object with a single key \"statements\" whose value is a "
        "list of strings.\n\n"
        f"Reference answer:\n{reference_answer}"
    )
    stmts_response = judge.judge(decompose_prompt)
    statements: list[str] = stmts_response.get("statements", [])

    if not statements:
        return {"score": 1.0, "attributable": 0, "total": 0, "missing": []}

    attr_prompt = (
        "For each statement below, decide whether it can be attributed to "
        "(i.e., is supported by) the provided context.  Return a JSON object "
        "with a single key \"attributions\" containing a list of objects, each "
        "with keys \"statement\" (str) and \"attributable\" (bool).\n\n"
        f"Context:\n{context_block}\n\n"
        f"Statements:\n{_numbered_list(statements)}"
    )
    attr_response = judge.judge(attr_prompt)
    attributions: list[dict] = attr_response.get("attributions", [])

    missing = [a["statement"] for a in attributions if not a.get("attributable", False)]
    attributable = len(statements) - len(missing)
    score = attributable / len(statements) if statements else 1.0

    return {
        "score": round(score, 4),
        "attributable": attributable,
        "total": len(statements),
        "missing": missing,
    }


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _numbered_list(items: list[str]) -> str:
    """Format a list as a numbered string for prompt clarity."""
    return "\n".join(f"{i + 1}. {item}" for i, item in enumerate(items))
