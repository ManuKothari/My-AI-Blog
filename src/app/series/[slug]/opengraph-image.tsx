import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard, loadOgFonts } from "@/lib/og";
import { getAllPosts } from "@/lib/posts";
import { SERIES_DEFINITIONS, getSeries } from "@/lib/series";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Series card from manukothari.com";
export const dynamicParams = false;

export function generateStaticParams() {
  return SERIES_DEFINITIONS.map(({ slug }) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [posts, fonts] = await Promise.all([getAllPosts(), loadOgFonts()]);
  const series = getSeries(slug, posts);
  if (!series) throw new Error(`No series for slug "${slug}"`);

  return new ImageResponse(
    (
      <OgCard
        kicker={`SERIES · ${series.posts.length} PARTS`}
        title={series.title}
        subtitle={series.description}
        meta={`${series.totalReadingTime} min total`}
      />
    ),
    { ...OG_SIZE, fonts },
  );
}
