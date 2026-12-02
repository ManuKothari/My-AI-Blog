"use client";

import { useState, useRef, type ChangeEvent } from "react";
import {
  ANALYZE_MAX_IMAGE_BYTES,
  ANALYZE_MAX_PROMPT_CHARS,
} from "@/lib/request-body";

const MAX_IMAGE_MB = Math.round(ANALYZE_MAX_IMAGE_BYTES / (1024 * 1024));
const TOO_LARGE_TEXT = `Image must be under ${MAX_IMAGE_MB} MB.`;
const REQUEST_TOO_LARGE_TEXT = `The request was too large. Shorten the prompt or use an image under ${MAX_IMAGE_MB} MB.`;

export default function MultimodalDemo() {
  const [imageData, setImageData] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    if (file.size > ANALYZE_MAX_IMAGE_BYTES) {
      setError(TOO_LARGE_TEXT);
      return;
    }
    setError(null);
    setAnalysis("");
    const reader = new FileReader();
    reader.onload = () => setImageData(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleAnalyze() {
    if (!imageData) return;
    setIsLoading(true);
    setAnalysis("");
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData, prompt: prompt || undefined }),
      });

      if (res.status === 413) throw new Error(REQUEST_TOO_LARGE_TEXT);
      if (!res.ok) {
        throw new Error(`Analysis failed: ${res.statusText}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();
      let result = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        result += decoder.decode(value, { stream: true });
        setAnalysis(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setIsLoading(false);
    }
  }

  function handleClear() {
    setImageData(null);
    setAnalysis("");
    setPrompt("");
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="space-y-8">
      <div className="border-2 border-dashed border-border rounded-xl p-8 text-center">
        {imageData ? (
          <div className="space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageData}
              alt="Uploaded image for analysis"
              className="max-h-80 mx-auto rounded-lg"
            />
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleClear}
                className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        ) : (
          <div>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-12 h-12 mx-auto text-subtle mb-4"
            >
              <path
                fillRule="evenodd"
                d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.16-5.159a1.5 1.5 0 00-2.12 0L3 16.061zm10.125-7.81a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-muted mb-4">
              Drop an image here or click to upload
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="block mx-auto text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-surface file:text-accent hover:file:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            />
          </div>
        )}
      </div>

      {imageData && (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="prompt"
              className="block text-sm font-medium mb-2"
            >
              Custom prompt (optional)
            </label>
            <input
              id="prompt"
              type="text"
              maxLength={ANALYZE_MAX_PROMPT_CHARS}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., What objects are in this image? Describe the mood."
              className="w-full px-4 py-2.5 text-sm rounded-lg border border-border bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
          <button
            onClick={handleAnalyze}
            disabled={isLoading}
            className="w-full px-6 py-3 bg-accent text-accent-contrast rounded-lg hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {isLoading ? "Analyzing..." : "Analyze with Gemini"}
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {analysis && (
        <div className="border border-border rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-3">Analysis</h2>
          <div className="prose prose-zinc dark:prose-invert max-w-none text-sm whitespace-pre-wrap">
            {analysis}
          </div>
        </div>
      )}

      <div className="border-t border-border pt-6 text-sm text-muted">
        <h3 className="font-semibold text-foreground mb-2">
          How it works
        </h3>
        <ul className="space-y-1.5 list-disc list-inside">
          <li>
            Your image is sent to Gemini 2.5 Flash via a Next.js API route
          </li>
          <li>
            The Vercel AI SDK streams the response token by token
          </li>
          <li>No images are stored — processing happens in real time</li>
          <li>
            This is the same architecture used in production multimodal RAG
            pipelines
          </li>
        </ul>
      </div>
    </div>
  );
}
