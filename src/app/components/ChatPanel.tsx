"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { prepareChatRequest } from "@/lib/chat-history";
import { REQUEST_TOO_LARGE_MESSAGE } from "@/lib/request-body";

const SUGGESTIONS = [
  "How does multimodal RAG work?",
  "What embedding model should I use?",
  "Explain cosine similarity search",
];

const ERROR_TEXT = "Couldn't get a reply. Please try again.";
const TOO_LONG_TEXT =
  "This conversation is too long to continue. Start a new chat.";

/** Keeps a single pasted message from approaching the server's body cap. */
const MAX_INPUT_CHARS = 2000;

/** Stable across renders so `useChat` keeps one chat instance. */
const transport = new DefaultChatTransport({
  prepareSendMessagesRequest: prepareChatRequest,
});

/** Chat UI behind the launcher; loaded on first open so the AI SDK stays out of initial JS. */
export default function ChatPanel({ open }: { open: boolean }) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const { messages, sendMessage, setMessages, clearError, stop, status, error } =
    useChat({ transport });
  // `submitted` covers the gap before the first stream chunk arrives.
  const busy = status === "submitted" || status === "streaming";
  const last = messages[messages.length - 1];
  const awaitingText =
    busy &&
    (last === undefined ||
      last.role === "user" ||
      !last.parts?.some((p) => p.type === "text" && p.text.length > 0));

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    messagesEndRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
    });
  }, [messages, error]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text });
    setInput("");
  }

  function handleNewChat() {
    stop();
    setMessages([]);
    clearError();
  }

  return (
    <div
      hidden={!open}
      role="dialog"
      aria-label="Ask Manu's AI"
      className="fixed bottom-24 right-6 z-50 flex h-[32rem] max-h-[calc(100vh-8rem)] w-96 max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border bg-surface px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold">Ask Manu&apos;s AI</h3>
          <p className="text-xs text-muted">
            Ask about RAG, LLMs, multimodal AI, or any blog topic
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleNewChat}
            className="shrink-0 rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:bg-background hover:text-foreground"
          >
            New chat
          </button>
        )}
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
                  disabled={busy}
                  onClick={() => sendMessage({ text: q })}
                  className="block w-full rounded-lg border border-border px-3 py-2 text-left text-muted transition-colors hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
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

        {awaitingText && (
          <div className="flex justify-start">
            <div className="rounded-xl bg-surface px-3 py-2 text-sm">
              <span className="motion-safe:animate-pulse">Thinking…</span>
            </div>
          </div>
        )}

        {error && (
          <p role="status" className="text-sm text-muted">
            {error.message === REQUEST_TOO_LARGE_MESSAGE ? TOO_LONG_TEXT : ERROR_TEXT}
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
            maxLength={MAX_INPUT_CHARS}
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-subtle"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-lg bg-accent px-4 py-2 text-sm text-accent-contrast transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
