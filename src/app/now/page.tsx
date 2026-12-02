import Link from "next/link";
import PageHeader from "@/app/components/PageHeader";
import JsonLd from "@/app/components/JsonLd";
import { breadcrumbSchema } from "@/lib/json-ld";
import { formatPostDate } from "@/lib/posts";
import { profile } from "@/lib/profile";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Now",
  description:
    "What Manu Kothari is writing, building, and exploring right now: production RAG, LLM evaluation, and agent frameworks.",
  path: "/now",
});

export default function NowPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Now", path: "/now" },
        ])}
      />
      <PageHeader
        kicker="Now"
        title="What I'm focused on"
        description={`Last updated ${formatPostDate(profile.now.updated)}`}
      />
      <div className="max-w-2xl space-y-10">
        {profile.now.sections.map((section, index) => (
          <section key={section.heading}>
            <h2 className="kicker mb-4">
              {String(index + 1).padStart(2, "0")} — {section.heading}
            </h2>
            <ul className="list-disc space-y-3 pl-5 text-lg marker:text-subtle">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-16 max-w-2xl border-t border-border pt-6 text-sm text-subtle">
        This is a{" "}
        <a
          href="https://nownownow.com/about"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          now page
        </a>
        , a snapshot of current priorities rather than a changelog. Older
        thinking lives in{" "}
        <Link href="/blog" className="text-accent underline underline-offset-2">
          the writing
        </Link>
        .
      </p>
    </main>
  );
}
