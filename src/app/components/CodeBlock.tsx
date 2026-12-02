"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";

const RESET_MS = 2000;

type CopyState = "idle" | "copied" | "failed";

const LABELS: Record<CopyState, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Copy failed",
};

/**
 * Reads the plain source text of a highlighted block: one line per
 * `[data-line]` element, else the raw text, minus one trailing newline.
 */
export function extractCodeText(pre: HTMLElement): string {
  const lines = pre.querySelectorAll("[data-line]");
  const text =
    lines.length > 0
      ? Array.from(lines, (line) => line.textContent ?? "").join("\n")
      : (pre.textContent ?? "");
  return text.endsWith("\n") ? text.slice(0, -1) : text;
}

type CodeBlockProps = ComponentPropsWithoutRef<"pre"> & {
  "data-language"?: string;
};

/** `pre` override for MDX: language label and a copy button above the code. */
export default function CodeBlock({ children, ...props }: CodeBlockProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [state, setState] = useState<CopyState>("idle");
  const language = props["data-language"];

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    if (!preRef.current) return;
    let next: CopyState = "copied";
    try {
      await navigator.clipboard.writeText(extractCodeText(preRef.current));
    } catch {
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), RESET_MS);
  }

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="uppercase tracking-wider">{language ?? "text"}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          aria-live="polite"
          className="rounded px-2 py-0.5 text-muted transition-colors hover:text-foreground"
        >
          {LABELS[state]}
        </button>
      </div>
      <pre ref={preRef} {...props}>
        {children}
      </pre>
    </div>
  );
}
