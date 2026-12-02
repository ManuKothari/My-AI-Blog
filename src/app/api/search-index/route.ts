import { getAllPosts } from "@/lib/posts";

export const dynamic = "force-static";

export async function GET() {
  const index = (await getAllPosts()).map((p) => ({
    slug: p.slug,
    title: p.title,
    description: p.description,
    tags: p.tags,
    date: p.date,
  }));
  return Response.json(index, {
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
