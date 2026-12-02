import Link from "next/link";
import PageHeader from "@/app/components/PageHeader";
import JsonLd from "@/app/components/JsonLd";
import { breadcrumbSchema } from "@/lib/json-ld";
import { profile, type Project } from "@/lib/profile";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Projects",
  description:
    "Open-source tools, live AI demos, and selected industry work by Manu Kothari, including the rag-eval evaluation framework.",
  path: "/projects",
});

const GROUPS: { kind: Project["kind"]; heading: string }[] = [
  { kind: "open-source", heading: "Open source" },
  { kind: "demo", heading: "Live demos" },
  { kind: "industry", heading: "Selected industry work" },
];

function ProjectLink({ project }: { project: Project }) {
  const className =
    "mt-4 inline-block font-mono text-sm text-accent underline underline-offset-2";
  if (project.external) {
    return (
      <a
        href={project.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        View on GitHub &rarr;
      </a>
    );
  }
  return (
    <Link href={project.href} className={className}>
      {project.kind === "demo" ? "Open the demo" : "Read more"} &rarr;
    </Link>
  );
}

export default function ProjectsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
        ])}
      />
      <PageHeader
        kicker="Projects"
        title="Things I've built"
        description="Open-source tooling, live demos, and the production systems behind the writing."
      />
      <div className="space-y-14">
        {GROUPS.map(({ kind, heading }, index) => {
          const items = profile.projects.filter((p) => p.kind === kind);
          if (items.length === 0) return null;
          return (
            <section key={kind}>
              <h2 className="kicker mb-6">
                {String(index + 1).padStart(2, "0")} — {heading}
              </h2>
              <div className="divide-y divide-border border-y border-border">
                {items.map((project) => (
                  <article key={project.slug} className="py-8">
                    {project.label ? (
                      <p className="kicker">{project.label}</p>
                    ) : null}
                    <h3 className="mt-1 text-2xl font-semibold tracking-tight">
                      {project.name}
                    </h3>
                    <p className="mt-3 max-w-2xl text-muted">{project.summary}</p>
                    {project.highlights.length > 0 ? (
                      <ul className="mt-4 max-w-2xl list-disc space-y-1 pl-5 text-sm marker:text-subtle">
                        {project.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    ) : null}
                    {project.stack.length > 0 ? (
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {project.stack.map((tech) => (
                          <li
                            key={tech}
                            className="rounded border border-border px-2 py-0.5 font-mono text-xs text-muted"
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <ProjectLink project={project} />
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
