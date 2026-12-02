"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

const SUGGESTIONS = [
  "How does multimodal RAG work?",
  "What embedding model should I use?",
  "Explain cosine similarity search",
];

const ERROR_TEXT =
  "Couldn't get a reply. Try a shorter message or try again.";

/** Chat UI behind the launcher; loaded on first open so the AI SDK stays out of initial JS. */
export default function ChatPanel({ open }: { open: boolean }) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat();
  const isStreaming = status === "streaming";

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    messagesEndRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
    });
  }, [messages, error]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage({ text: input.trim() });
    setInput("");
  }

  return (
    <div
      hidden={!open}
      role="dialog"
      aria-label="Ask Manu's AI"
      className="fixed bottom-24 right-6 z-50 flex h-[32rem] max-h-[calc(100vh-8rem)] w-96 max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
    >
      <div className="border-b border-border bg-surface px-4 py-3">
        <h3 className="text-sm font-semibold">Ask Manu&apos;s AI</h3>
        <p className="text-xs text-muted">
          Ask about RAG, LLMs, multimodal AI, or any blog topic
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <div className="mt-8 text-center text-sm text-muted">
            <p className="mb-4">Try asking:</p>
            <div className="space-y-2">
              {SUGGESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage({ text: q })}
                  className="block w-full rounded-lg border border-border px-3 py-2 text-left text-muted transition-colors hover:bg-surface hover:text-foreground"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-accent text-accent-contrast"
                  : "bg-surface text-foreground"
              }`}
            >
              {m.parts
                ?.filter((p) => p.type === "text")
                .map((p, i) => (
                  <span key={i} className="whitespace-pre-wrap">
                    {p.text}
                  </span>
                ))}
            </div>
          </div>
        ))}

        {isStreaming &&
          messages.length > 0 &&
          messages[messages.length - 1].role === "user" && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-surface px-3 py-2 text-sm">
                <span className="motion-safe:animate-pulse">Thinking…</span>
              </div>
            </div>
          )}

        {error && (
          <p role="status" className="text-sm text-muted">
            {ERROR_TEXT}
          </p>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-border px-4 py-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask something..."
            aria-label="Message"
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-subtle"
            disabled={isStreaming}
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="rounded-lg bg-accent px-4 py-2 text-sm text-accent-contrast transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
