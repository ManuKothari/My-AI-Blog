import { buildLlmsTxt } from "@/lib/feeds";
import { getAllPosts } from "@/lib/posts";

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
    title: "Topics",
    path: "/blog/tags",
    description: "Posts grouped by topic",
  },
];

export async function GET() {
  const body = buildLlmsTxt({ posts: await getAllPosts(), pages: PAGES });
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
