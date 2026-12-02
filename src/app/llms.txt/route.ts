import { buildLlmsTxt } from "@/lib/feeds";
import { getAllPosts } from "@/lib/posts";
import { getAllSeries, seriesHref } from "@/lib/series";
import { TOPIC_HUBS, tagHref } from "@/lib/topics";

export const dynamic = "force-static";

const PAGES = [
  {
    title: "About",
    path: "/about",
    description: "Background, experience, education, and focus areas",
  },
  {
    title: "Projects",
    path: "/projects",
    description: "Open-source work, live demos, and industry projects",
  },
  {
    title: "Now",
    path: "/now",
    description: "What is currently being written, built, and explored",
  },
  {
    title: "Series",
    path: "/series",
    description: "Multi-part guides read in order",
  },
  {
    title: "Topics",
    path: "/blog/tags",
    description: "Posts grouped by topic",
  },
];

export async function GET() {
  const posts = await getAllPosts();
  const topics = TOPIC_HUBS.map((hub) => ({
    title: hub.title,
    path: tagHref(hub.tag),
    description: hub.intro,
  }));
  const series = getAllSeries(posts).map((s) => ({
    title: s.title,
    path: seriesHref(s.slug),
    description: s.description,
    posts: s.posts,
  }));
  const body = buildLlmsTxt({ posts, pages: PAGES, topics, series });
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
