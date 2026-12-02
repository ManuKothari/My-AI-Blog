import Link from "next/link";
import HeroBackdrop from "./HeroBackdrop";

const ctaPrimary =
  "rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-contrast transition-opacity hover:opacity-90";
const ctaSecondary =
  "rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:text-accent";

/**
 * Home hero. The H1 and text render on the server, so the largest contentful
 * paint is text; the decorative field behind it hydrates after idle.
 */
export default function HomeHero() {
  return (
    <section className="relative overflow-x-clip border-b border-border">
      <HeroBackdrop />
      {/* `isolate` keeps the scrim (z -10) above the canvas and below the copy. */}
      <div className="relative isolate mx-auto max-w-5xl px-6 py-20 sm:py-28">
        <div aria-hidden="true" className="hero-scrim" />
        <p className="kicker">Notebook</p>
        <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl">
          Manu Kothari
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          I build production-grade AI systems, specializing in Large Language
          Models, Natural Language Processing, and Retrieval-Augmented
          Generation (RAG). Currently engineering machine learning solutions at
          Apple, with previous award-winning AI implementations at Myntra. I
          write about taking AI from prototype to production.
        </p>
        <p className="mt-6 font-mono text-sm text-muted">
          <span className="text-accent">~ $</span> whoami
          <br />
          Senior Machine Learning Engineer | AI &amp; RAG Specialist
          <span
            aria-hidden="true"
            className="ml-1 inline-block h-4 w-2 translate-y-0.5 bg-accent motion-safe:animate-pulse"
          />
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/blog" className={ctaPrimary}>
            Writing
          </Link>
          <Link href="/projects" className={ctaSecondary}>
            Projects
          </Link>
          <span className="hidden font-mono text-xs text-subtle sm:inline">
            or press <kbd className="rounded border border-border px-1.5 py-0.5">⌘K</kbd>{" "}
            to search
          </span>
        </div>
      </div>
    </section>
  );
}
