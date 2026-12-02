import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard, loadOgFonts, postOgKicker } from "@/lib/og";
import { getSeriesNavigation } from "@/lib/post-relations";
import {
  formatPostDate,
  getAllPostSlugs,
  getAllPosts,
  getPostMeta,
} from "@/lib/posts";

export const size = OG_SIZE;
export const contentType = "image/png";
// Static: a per-post alt needs generateImageMetadata, which changes image URLs.
export const alt = "Article card from manukothari.com";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getAllPostSlugs()).map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [meta, all, fonts] = await Promise.all([
    getPostMeta(slug),
    getAllPosts(),
    loadOgFonts(),
  ]);
  if (!meta) throw new Error(`No post for slug "${slug}"`);

  return new ImageResponse(
    (
      <OgCard
        kicker={postOgKicker(meta, getSeriesNavigation(meta, all))}
        title={meta.title}
        meta={`${formatPostDate(meta.date)} · ${meta.readingTime} min read`}
      />
    ),
    { ...OG_SIZE, fonts },
  );
}
