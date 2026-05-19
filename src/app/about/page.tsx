import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "Manu Kothari — Senior ML Engineer specializing in LLMs, RAG, and production AI systems.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-12 border-b pb-8">
        <Link
          href="/"
          className="text-sm text-blue-600 dark:text-blue-400"
        >
          &larr; Home
        </Link>
        <h1 className="text-4xl font-bold mt-4">About Me</h1>
      </header>

      <div className="prose prose-zinc dark:prose-invert max-w-none">
        <p>
          I&apos;m a Senior Machine Learning Engineer specializing in Large
          Language Models, Retrieval-Augmented Generation, and multimodal AI
          systems. I build production-grade ML infrastructure that scales.
        </p>

        <h2>What I Do</h2>
        <ul>
          <li>
            <strong>RAG Systems</strong> — Design and deploy retrieval-augmented
            generation pipelines for semantic search, knowledge bases, and
            conversational AI
          </li>
          <li>
            <strong>LLM Applications</strong> — Fine-tuning, evaluation, prompt
            engineering, and production deployment of large language models
          </li>
          <li>
            <strong>Multimodal AI</strong> — Building systems that understand
            and reason across text, images, audio, and video
          </li>
          <li>
            <strong>MLOps</strong> — End-to-end ML pipelines, model monitoring,
            and deployment at scale
          </li>
        </ul>

        <h2>Experience</h2>
        <ul>
          <li>
            <strong>Apple</strong> — Machine Learning Engineer, building ML
            solutions at scale
          </li>
          <li>
            <strong>Myntra</strong> — Award-winning AI implementations in
            e-commerce personalization and search
          </li>
        </ul>

        <h2>Speaking &amp; Community</h2>
        <p>
          I write about taking AI from prototype to production. Topics I cover
          include RAG architecture, LLM evaluation, multimodal embeddings, and
          agentic AI patterns.
        </p>
        <p>
          Interested in having me speak at your event or collaborate on a
          project? Reach out on{" "}
          <a
            href="https://linkedin.com/in/manukothari"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>{" "}
          or{" "}
          <a
            href="https://github.com/ManuKothari"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          .
        </p>

        <h2>Projects</h2>
        <p>
          Check out my{" "}
          <Link href="/blog">technical articles</Link> for deep dives into
          production AI systems.
        </p>
      </div>
    </main>
  );
}
