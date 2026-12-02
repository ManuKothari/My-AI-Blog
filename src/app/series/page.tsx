import type { Metadata } from "next";
import { getAllPosts } from "@/lib/posts";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/json-ld";
import { getAllSeries, seriesHref } from "@/lib/series";
import JsonLd from "../components/JsonLd";
import PageHeader from "../components/PageHeader";
import SeriesCard from "../components/SeriesCard";

const DESCRIPTION =
  "Two multi-part guides to read in order: Agentic Workflows in Practice, from agent loop to launch review, and Production RAG, from pipeline to evaluation.";

export const metadata: Metadata = buildPageMetadata({
  title: "Series: Agentic Workflows and Production RAG",
  description: DESCRIPTION,
  path: "/series",
});

export default async function SeriesIndex() {
  const series = getAllSeries(await getAllPosts());
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker="Series"
        title="Series"
        description="Long-form guides built to be read in order. Each part fixes one failure and hands off to the next."
      />
      <ul className="grid gap-6 md:grid-cols-2">
        {series.map((s) => (
          <li key={s.slug}>
            <SeriesCard series={s} />
          </li>
        ))}
      </ul>
      <JsonLd
        data={[
          collectionPageSchema({
            name: "Series",
            description: DESCRIPTION,
            path: "/series",
            items: series.map((s) => ({ name: s.title, path: seriesHref(s.slug) })),
          }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Series", path: "/series" },
          ]),
        ]}
      />
    </main>
  );
}
