# Content Review Checklist

Claims in the rewritten posts that could not be verified offline. Tick each item after checking it against a primary source, then correct the post or the claim.

Note: older post dates (`date`) are editorial. Every post carries `updated: 2026-12-02`.

## Agentic Workflows in Practice

### Agentic Workflow Anatomy: Build the Agent Loop Step by Step (`anatomy-of-an-agentic-workflow`)

- [ ] `gemini-2.5-flash` is still a live model id (code under "v0: The naive loop"; also used in the "same stop conditions in the SDK" example).
- [ ] Vercel AI SDK `ai` v6 behavior: `generateText` default `stopWhen` of `stepCountIs(1)`, `hasToolCall`, `StopCondition` signature, `ToolLoopAgent` default of `stepCountIs(20)` ("v0" and "The same stop conditions in the SDK's own loop"). Code was type-checked against a scripted model, not run live.
- [ ] Claim that errors thrown from `execute` reach the model as an error result and schema violations return the schema error ("v2: Tool errors are prompts").
- [ ] Illustrative token arithmetic (1,000-token prefix, 500 per step; 32,500 and 115,000 totals) is labeled illustrative ("v1"). Confirm the label survives edits.

### Context Engineering for Long-Running Agents: A Token Budget (`context-engineering-for-long-running-agents`)

- [ ] "Lost in the Middle" (Liu et al., 2023) is cited by name only, with no link (section "Why a bigger window does not settle it"). Add the link or arXiv id and confirm the finding as paraphrased.
- [ ] Prompt caching described generically: minimum prefix, lifetime, automatic or opt-in vary by provider (section "What does a cache-friendly prompt look like?" and "When long context makes all this unnecessary").
- [ ] AI SDK names: `pruneMessages`, `prepareStep` returning `activeTools` and `messages`, and the claim that a step override applies to that step only ("Keep the always-on prompt small", "How do you clear stale tool output safely?").
- [ ] `gemini-2.5-flash` is not named here, but confirm the cross-post references to `src/lib/chat-history.ts` (`trimHistory`: message cap and byte budget, newest message always kept, starts on a user turn) still match the source.
- [ ] Synthetic figures (612,000 / 264,000 tokens; the 30-step scripted run with the cut moving every third step) are labeled synthetic. The scripted run was not reproduced in this review.
- [ ] Claim that "some platforms offer server-side clearing or compaction" (last section) names no vendor; confirm or cite.

### Multi-Agent Orchestration Patterns: When Each One Pays Off (`orchestrating-multi-agent-workflows`)

- [ ] Token figures for the pull-request review (24,000 diff, 4,000 brief, 72,000 fan-out, 84,000 by concern, 60,000 subagent read) are illustrative; confirm the labels ("The running example", "Orchestrator and subagents").
- [ ] Prompt caching mention under "Fan-out and fan-in" is generic.
- [ ] The executor code was syntax- and behavior-checked with a stub runner only; re-run `runGraph` with the example graph and confirm the stated output (`cross-file` skipped, zero attempts).

### Evaluating Agent Trajectories: A Worked Example with pass^k (`evaluating-agent-trajectories`)

- [ ] pass@k estimator attributed to the HumanEval work (Chen et al., 2021) and pass^k to tau-bench (Yao et al., 2024), from memory and without links (Step 3). Add links and confirm the unbiased-estimator forms `1 - C(n-c,k)/C(n,k)` and `C(c,k)/C(n,k)`.
- [ ] All 15 runs, the 20-note judge sample, and every score are synthetic and labeled as invented (opening paragraph, "The dataset", Step 4). Recompute the tables once: 13/15, 12/15, 11/15; pass@3 mean 0.967; pass^3 mean 0.467; kappa 0.50.
- [ ] Judge-bias table (position, verbosity, self-preference, leniency) is stated as general knowledge with no citation; the MT-Bench citation appears only in the RAG judge post.
- [ ] Code (`trajectoryMetrics`, `passAtK`, `passHatK`) was checked for syntax and by hand, not as a published package.

### Agent Guardrails: Threat Model, Controls, and a Policy Gate (`guardrails-and-safe-autonomy-for-agents`)

- [ ] "Lethal trifecta" attribution to Simon Willison ("widely attributed", section "The lethal trifecta"). Confirm the original post, date, and the three legs as he states them; add a link.
- [ ] Confused-deputy and indirect-prompt-injection framing is general security knowledge with no citations; consider linking OWASP LLM Top 10 or equivalent.
- [ ] Policy-gate regex behavior and the six example verdicts in the code comments ("A fail-closed policy gate"); run them as a test. `git diff --no-index` as an arbitrary-read vector should be confirmed against current git docs.
- [ ] Launch checklist items are recommendations, not measured results.

### Shipping Agentic Workflows to Production: A Launch Review (`shipping-agentic-workflows-to-production`)

- [ ] OpenTelemetry generative-AI span conventions "have been changing" (section "Can a failed run be reconstructed afterward?"). Check current status (experimental or stable) before publishing.
- [ ] Prompt caching described generically ("What does one run cost at the 95th percentile?").
- [ ] Cost figures (b = 6,000, g = 1,500; 90,000 and 405,000 tokens) are labeled illustrative and synthetic. Arithmetic was rechecked: 8 steps = 90,000; 20 steps = 405,000.
- [ ] Advice to pin "dated snapshots" assumes the provider offers them; confirm for the model in use.
- [ ] Code (`RunBudget`, `withDeadline`, `runLoop`, `withRetry`) was checked for syntax and by reading; confirm the "stalled within the step timeout" test passes.

## Production RAG

### Multimodal RAG with Gemini: Build Semantic Image Search (`multimodal-rag-gemini`)

- [ ] `gemini-embedding-2-preview` is a live id and supports image input; `task_type` (`RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`) support for image input is stated as unmeasured ("Embed" section).
- [ ] 768-dimension truncation via `output_dimensionality` preserves quality for this model; unmeasured ("Embed" section, "Dimensions and memory").
- [ ] google-genai 2.5.0 behavior: bare parts grouped into one `Content` for `gemini-embedding-2*` models ("silent merging"). The snippets were run with the HTTP layer stubbed only.
- [ ] AI SDK: `providerOptions.google.content`, `GoogleEmbeddingModelOptions`, `google.embedding(...)` names (TypeScript snippet).
- [ ] `gemini-2.5-flash` rerank model and `gemini-2.5-pro` swap are still live ids.
- [ ] Claim that `gemini-embedding-exp-03-07` was retired upstream (table, "Model lifecycle").
- [ ] Pillow needs `pillow-heif` for HEIC; request-size and MIME limits for the embedding model ("What breaks first").
- [ ] Cost arithmetic (400 searches x 50 images = 20,000 embeddings) is price-free; confirm no price figures crept in.
- [ ] Python snippets (ingest, search, rerank, evaluate) were not run against the live API.

### Advanced RAG Patterns: What Each Fixes and What It Costs (`advanced-rag-patterns-production`)

- [ ] Cohere Rerank and BAAI `bge-reranker-v2` family named as examples ("Reranking"); confirm they are current and the descriptions hold.
- [ ] "`ts_rank` is not BM25" in Postgres full-text search ("Hybrid retrieval").
- [ ] RRF constant k = 60 and citation (Cormack, Clarke, Buttcher, SIGIR 2009): no link; confirm.
- [ ] ColBERTv2 (Santhanam et al., 2022; arXiv:2112.01488), Self-RAG (arXiv:2310.11511) and RAGAS (arXiv:2309.15217): confirm ids resolve to those papers. Self-RAG venue given as ICLR 2024; confirm.
- [ ] CRAG (Yan et al., 2024) and RAPTOR (Sarthi et al., 2024) are cited by title only with no arXiv id (closing "Primary sources" paragraph). Add ids and confirm the descriptions (CRAG: correct / ambiguous / incorrect routing with web search).
- [ ] RAPTOR: the paper clusters UMAP-reduced embeddings with Gaussian mixture models; the post sketch uses k-means and says so. Confirm the "N/9 summaries" arithmetic is described as illustrative.
- [ ] Gemini Google Search grounding described as a tool attached to generation (section "Corrective RAG").
- [ ] Code samples (RRF, rerank, grade, router, `build_tree`) were not run against live services.

### Agentic RAG with Google ADK: A Working Agent, File by File (`agentic-rag-google-adk`)

- [ ] ADK names recalled from 1.x docs and unverified: `Agent`, `ToolContext`, `Runner.run_async`, `RunConfig(max_llm_calls=...)`, `InMemorySessionService.create_session`, `event.get_function_calls()`, `is_final_response()` (the post says ADK wiring was only syntax-checked, "Project layout and a note on ADK versions").
- [ ] `root_agent` variable plus `__init__.py` import as the discovery convention for the ADK CLI and dev UI ("agent.py" section).
- [ ] Claim that ADK builds the function declaration from name, type hints and docstring, and leaves `tool_context` out; `{name}` instruction placeholders filled from session state; state writes recorded on assignment.
- [ ] Built-in `google_search` restriction (cannot share an agent with function tools) and the `AgentTool` workaround ("Adding web search"); the post hedges, but confirm the current state.
- [ ] The annotated trace is hand-written and illustrative, against an invented corpus; confirm the label stays.
- [ ] Cost model (400 + 1,500 token assumptions; 10,600 tokens for n = 3) is illustrative.
- [ ] `corpus.py` embeds the query without normalizing it; ranking is unaffected, but scores are not cosine. Confirm that is acceptable.
- [ ] `gemini-embedding-2-preview` and `gemini-2.5-flash` ids (see multimodal post).
- [ ] Companion `rag-eval` trajectory metrics (`RetrievalStep`, retrieval efficiency, query diversity, convergence) exist as described.

### RAG Evaluation with a Gemini Judge: Metrics and Calibration (`evaluating-rag-gemini-judge`)

- [ ] `rag-eval` behaviors were taken from source reading, not execution (section "What does the companion rag-eval package do?"): faithfulness divides by decomposed claims, so a skipped claim counts as supported; `context_recall` reports 0.0 when no case has a reference answer; no temperature is set; default judge `gemini-2.5-flash`; price table dated May 2025; version 0.1.0, Apache-2.0. Re-read `/Users/manukothari/Projects/my-ai-blog/packages/rag-eval` to confirm each.
- [ ] Tables 1 and 2 (kappa 0.576, bootstrap 0.40 to 0.73, p-values 0.035 / 0.015 / 0.039) are synthetic and labeled "Illustrative, synthetic". Re-run the printed code to confirm the interval and recompute the binomial p-values.
- [ ] MT-Bench (Zheng et al., arXiv:2306.05685) and RAGAS (arXiv:2309.15217) ids and the paraphrased findings.
- [ ] `gemini-2.5-pro` judge id; Gemini structured-output link.
- [ ] "Cost is arithmetic" call counts (4 per case; 600 for 100 cases with recall) match the package.

## Other posts

### Agentic AI Stack Compared: ADK, LangGraph, CrewAI, AI SDK (`agentic-ai-stack-frameworks`)

- [ ] Scorecard ratings (table under "The scorecard") are judgments; re-check each cell against current docs.
- [ ] CrewAI: Flows as the event-driven layer, persistence and memory options, tracing options; `crewai-tools` MCP adapter.
- [ ] LangGraph: recursion-limit behavior ("raises an error"), checkpointers and human interrupts, `langchain-mcp-adapters`; LangSmith as a separate hosted product.
- [ ] ADK: announced at Google Cloud Next in April 2025; session scopes (session, user, app); `SequentialAgent` / `ParallelAgent` / `LoopAgent`; Vertex AI Agent Engine; OpenTelemetry-based tracing and Cloud Trace; Java support.
- [ ] AI SDK: OpenTelemetry telemetry "still flagged experimental"; `@ai-sdk/mcp`; recommendation of HTTP transport for production; Streamable HTTP superseding HTTP plus SSE.
- [ ] Model ids `gemini-2.5-flash` and `gemini-2.5-pro` in all four code samples.
- [ ] Python sketches (ADK, LangGraph, CrewAI) were syntax-checked only, not run against the libraries.

### Fine-Tuning Gemma on Vertex AI: When to Do It and How (`fine-tuning-gemma-vertex-ai`)

- [ ] Gemma 3 report arXiv:2503.19786: sizes 1B / 4B / 12B / 27B, 1B text-only, SigLIP encoder for the others.
- [ ] Vocabulary of about 262,000 tokens and the derived logit-memory figures (4.3 GB per 4,096-token sequence; 17 GB for four), "depending on the trainer's loss implementation".
- [ ] fp16 overflow reports for Gemma models, and T4 lacking native bf16 (table row "Precision").
- [ ] LIMA (arXiv:2305.11206), LoRA (arXiv:2106.09685, "10,000 times fewer trainable parameters"), QLoRA (arXiv:2305.14314) ids and claims.
- [ ] TRL: prompt-completion format, completion-only loss by default in recent releases, `max_length` versus older `max_seq_length`; `google/gemma-3-4b-it` gating on Hugging Face.
- [ ] Vertex AI: `gcloud ai custom-jobs create` flags and `a2-highgpu-1g` / `NVIDIA_TESLA_A100` worker-pool spec (labeled an outline); vLLM-based serving containers; multi-LoRA hosting on one vLLM replica for Gemma; FP8 / INT4 serving quantization; whether endpoints scale to zero.
- [ ] Python (TRL/PEFT) and gcloud snippets were syntax-checked only.
- [ ] 2,000 examples x 300 tokens x 3 epochs = 1.8 million tokens, and the accuracy standard-error example, are synthetic arithmetic.

## Synthetic data and cost figures (confirm each carries its label)

- [ ] `anatomy-of-an-agentic-workflow`: v1 token arithmetic ("illustrative numbers").
- [ ] `context-engineering-for-long-running-agents`: 612,000 / 264,000-token example and the scripted 30-step run ("synthetic").
- [ ] `orchestrating-multi-agent-workflows`: PR review token figures ("illustrative").
- [ ] `evaluating-agent-trajectories`: 15 runs, 20-note judge sample (opening and "Step 4": "invented", "synthetic").
- [ ] `shipping-agentic-workflows-to-production`: b = 6,000, g = 1,500 cost example; release manifest ids ("illustrative", "synthetic").
- [ ] `agentic-rag-google-adk`: annotated trace ("illustrative ... not a recorded run") and 10,600-token cost model.
- [ ] `evaluating-rag-gemini-judge`: Table 1 and Table 2 ("Illustrative, synthetic").
- [ ] `advanced-rag-patterns-production`: "ten thousand chunks ... 1,100 calls" ("illustrative").
- [ ] `multimodal-rag-gemini`: 50,000-photo matrix size and 400-search crossover (arithmetic only; no prices).
- [ ] `fine-tuning-gemma-vertex-ai`: "A synthetic job of 2,000 examples".

## Code that was only syntax-checked or stub-run

- [ ] ADK (agentic RAG post; frameworks post).
- [ ] LangGraph and CrewAI (frameworks post).
- [ ] TRL / PEFT and gcloud (Gemma post).
- [ ] google-genai calls run with the HTTP layer stubbed (multimodal post); not run live.
- [ ] Vercel AI SDK TypeScript (agentic posts) type-checked and run against a scripted model, not a live Gemini endpoint.
