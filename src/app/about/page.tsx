import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import JsonLd from "../components/JsonLd";
import PageHeader from "../components/PageHeader";
import { breadcrumbSchema, profilePageSchema } from "@/lib/json-ld";
import { formatPostDate, getAllPosts } from "@/lib/posts";
import { profile } from "@/lib/profile";
import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const metadata = buildPageMetadata({
  title: "About",
  description:
    "Manu Kothari — Senior ML Engineer at Apple, specializing in LLMs, RAG, and production AI systems. Georgia Tech CS (ML), University Gold Medalist.",
  path: "/about",
});

const SECOND_PARAGRAPH =
  "Before Apple, I built award-winning AI systems at Myntra (Walmart-Flipkart Group) that shipped to millions of users. I hold an M.S. in Computer Science (ML) from Georgia Tech with a 4.0 GPA and a B.E. from PES Institute of Technology as University Gold Medalist.";

const WRITING_BLURB =
  "I write about taking AI from prototype to production: RAG architectures, LLM evaluation, multimodal embeddings, agentic systems, and the engineering that makes them reliable at scale.";

const link =
  "text-accent underline decoration-border underline-offset-4 transition-colors hover:decoration-accent";

function Section({
  id,
  index,
  heading,
  children,
}: {
  id: string;
  index: number;
  heading: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-14">
      <h2 id={id} className="kicker mb-6">
        {String(index).padStart(2, "0")} — {heading}
      </h2>
      {children}
    </section>
  );
}

function Intro() {
  const contacts = [
    { label: "LinkedIn", href: siteConfig.socials.linkedin, external: true },
    { label: "GitHub", href: siteConfig.socials.github, external: true },
    { label: "Email", href: `mailto:${siteConfig.email}`, external: false },
  ];
  return (
    <div className="flex flex-col items-start gap-8 sm:flex-row">
      <Image
        src={siteConfig.avatar}
        alt={`Portrait of ${siteConfig.name}`}
        width={180}
        height={180}
        preload
        className="h-[180px] w-[180px] shrink-0 rounded-lg border border-border object-cover"
      />
      <div className="max-w-2xl space-y-4 text-lg">
        <p>{profile.summary}</p>
        <p className="text-muted">{SECOND_PARAGRAPH}</p>
        <p className="text-muted">{WRITING_BLURB}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-base">
          {contacts.map(({ label, href, external }) => (
            <li key={label}>
              <a
                href={href}
                className={link}
                {...(external
                  ? { target: "_blank", rel: "me noopener noreferrer" }
                  : {})}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FocusAreas() {
  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {profile.focusAreas.map((area) => (
        <li key={area.name}>
          <h3 className="font-semibold">{area.name}</h3>
          <p className="mt-1 text-muted">{area.description}</p>
        </li>
      ))}
    </ul>
  );
}

function Experience() {
  return (
    <ol className="space-y-10 border-l border-border pl-6">
      {profile.experience.map((job) => (
        <li key={job.organization}>
          <h3 className="font-semibold">
            {job.organization}
            <span className="font-normal text-muted"> — {job.location}</span>
          </h3>
          <ul className="mt-1 font-mono text-[0.8125rem] text-subtle">
            {job.roles.map((role) => (
              <li key={role.title}>
                {role.title} ({role.start} – {role.end ?? "Present"})
              </li>
            ))}
          </ul>
          <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-subtle">
            {job.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function Education() {
  return (
    <ul className="space-y-4">
      {profile.education.map((entry) => (
        <li key={entry.institution}>
          <p className="font-semibold">{entry.institution}</p>
          <p className="text-muted">
            {entry.degree}
            {entry.detail ? ` · ${entry.detail}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Honors() {
  return (
    <ul className="space-y-3">
      {profile.honors.map((honor) => (
        <li key={`${honor.year}-${honor.title}`} className="flex gap-4">
          <span className="w-12 shrink-0 font-mono text-sm text-subtle">
            {honor.year}
          </span>
          <span>{honor.title}</span>
        </li>
      ))}
    </ul>
  );
}

function OpenSource() {
  const projects = profile.projects.filter((p) => p.kind === "open-source");
  return (
    <>
      <ul className="space-y-4">
        {projects.map((project) => (
          <li key={project.slug}>
            <a
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${link} font-semibold`}
            >
              {project.name}
            </a>
            <span className="text-muted"> — {project.summary}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-muted">
        More in{" "}
        <Link href="/projects" className={link}>
          projects
        </Link>{" "}
        and the{" "}
        <Link href="/demos" className={link}>
          interactive demos
        </Link>
        .
      </p>
    </>
  );
}

function Speaking() {
  if (profile.talks.length > 0) {
    return (
      <ul className="space-y-3">
        {profile.talks.map((talk) => (
          <li key={`${talk.event}-${talk.title}`}>
            {talk.href ? (
              <a href={talk.href} className={link}>
                {talk.title}
              </a>
            ) : (
              talk.title
            )}
            <span className="text-muted">
              {" "}
              — {talk.event}, {talk.date}
            </span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="max-w-2xl space-y-4">
      <p className="text-muted">{profile.speakingTopics}</p>
      <p>
        Interested in having me speak at your event or collaborate on a project?
        Reach out by{" "}
        <a href={`mailto:${siteConfig.email}`} className={link}>
          email
        </a>{" "}
        or on{" "}
        <a
          href={siteConfig.socials.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className={link}
        >
          LinkedIn
        </a>
        .
      </p>
    </div>
  );
}

export default async function AboutPage() {
  const writing = (await getAllPosts()).slice(0, 4);
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker="About"
        title="About Me"
        description={profile.headline}
      />
      <Intro />
      <Section id="focus" index={1} heading="Focus areas">
        <FocusAreas />
      </Section>
      <Section id="experience" index={2} heading="Experience">
        <Experience />
      </Section>
      <Section id="education" index={3} heading="Education">
        <Education />
      </Section>
      <Section id="honors" index={4} heading="Honors & awards">
        <Honors />
      </Section>
      <Section id="open-source" index={5} heading="Open source & projects">
        <OpenSource />
      </Section>
      <Section id="writing" index={6} heading="Selected writing">
        <ul className="space-y-3">
          {writing.map((post) => (
            <li key={post.slug}>
              <Link href={`/blog/${post.slug}`} className={link}>
                {post.title}
              </Link>
              <span className="font-mono text-[0.8125rem] text-subtle">
                {" "}
                · {formatPostDate(post.date)}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="speaking" index={7} heading="Speaking & community">
        <Speaking />
      </Section>
      <JsonLd
        data={[
          profilePageSchema(),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
        ]}
      />
    </main>
  );
}
