import type { Metadata } from "next";
import MultimodalDemo from "./MultimodalDemo";

export const metadata: Metadata = {
  title: "Multimodal AI Demo",
  description:
    "Upload an image and watch Gemini analyze it in real time. A live demonstration of multimodal AI capabilities.",
  alternates: { canonical: "/demos/multimodal" },
};

export default function MultimodalDemoPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-10 border-b pb-8">
        <span className="text-sm font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide">
          Live Demo
        </span>
        <h1 className="text-4xl font-bold mt-2">Multimodal AI Analysis</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mt-3 text-lg">
          Upload an image and watch Gemini 2.5 Flash analyze it in real time.
          This demo uses the Vercel AI SDK for streaming and the Google
          Generative AI provider.
        </p>
      </header>
      <MultimodalDemo />
    </main>
  );
}
