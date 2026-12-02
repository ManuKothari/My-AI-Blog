import Link from "next/link";
import JsonLd from "../components/JsonLd";
import PageHeader from "../components/PageHeader";
import { breadcrumbSchema } from "@/lib/json-ld";
import { profile } from "@/lib/profile";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Interactive Demos",
  description:
    "Live AI demos showcasing multimodal analysis, embedding visualization, and RAG systems built with Gemini and the Vercel AI SDK.",
  path: "/demos",
});

const BUILT_WITH = [
  "Next.js 16",
  "Vercel AI SDK",
  "Gemini 2.5 Flash",
  "Gemini Embeddings",
  "React 19",
  "Tailwind CSS 4",
];

export default function DemosPage() {
  const demos = profile.projects.filter((p) => p.kind === "demo");
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker="Demos"
        title="Interactive Demos"
        description="Live AI demonstrations built with Gemini, the Vercel AI SDK, and Next.js. Each demo is open source and explained in the accompanying blog articles."
      />

      <div className="grid gap-6 md:grid-cols-2">
        {demos.map((demo) => (
          <Link
            key={demo.slug}
            href={demo.href}
            className="group rounded-lg border border-border p-6 transition-colors hover:bg-surface"
          >
            {demo.label ? <span className="kicker">{demo.label}</span> : null}
            <h2 className="mb-2 mt-2 text-xl font-semibold tracking-tight transition-colors group-hover:text-accent">
              {demo.name}
            </h2>
            <p className="text-sm text-muted">{demo.summary}</p>
          </Link>
        ))}
      </div>

      <div className="mt-12 border-t border-border pt-8">
        <h2 className="kicker mb-4">Built with</h2>
        <ul className="flex flex-wrap gap-2">
          {BUILT_WITH.map((tech) => (
            <li
              key={tech}
              className="rounded border border-border px-2.5 py-1 font-mono text-xs text-muted"
            >
              {tech}
            </li>
          ))}
        </ul>
      </div>

      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Demos", path: "/demos" },
        ])}
      />
    </main>
  );
}
