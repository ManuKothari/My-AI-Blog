import {
  streamText,
  convertToModelMessages,
  safeValidateUIMessages,
} from "ai";
import { google } from "@ai-sdk/google";
import { getAllPosts } from "@/lib/posts";
import { CHAT_MAX_BODY_BYTES, readJsonBody } from "@/lib/request-body";
import { promises as fs } from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const POSTS_DIR = path.join(process.cwd(), "content/posts");

async function loadBlogContent(): Promise<string> {
  const posts = await getAllPosts();
  const contents = await Promise.all(
    posts.map(async (post) => {
      const raw = await fs.readFile(
        path.join(POSTS_DIR, `${post.slug}.mdx`),
        "utf8",
      );
      const { content } = matter(raw);
      return `# ${post.title}\nDate: ${post.date}\nTags: ${post.tags.join(", ")}\n\n${content}`;
    }),
  );
  return contents.join("\n\n---\n\n");
}

export async function POST(req: Request) {
  const body = await readJsonBody(req, CHAT_MAX_BODY_BYTES);
  if (!body.ok) return body.response;
  const { messages } = (body.data ?? {}) as { messages?: unknown };
  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response("Missing messages", { status: 400 });
  }
  const validated = await safeValidateUIMessages({ messages });
  if (
    !validated.success ||
    validated.data.some(({ role }) => role !== "user" && role !== "assistant")
  ) {
    return new Response("Invalid messages", { status: 400 });
  }
  const uiMessages = validated.data;

  const blogContent = await loadBlogContent();

  const result = streamText({
    model: google("gemini-2.5-flash"),
    system: `You are Manu Kothari's AI assistant on his personal blog. You answer questions about Manu's work, expertise, and the content of his blog articles.

About Manu: Senior Machine Learning Engineer specializing in LLMs, RAG, multimodal AI, and production ML systems. Previously worked at Myntra with award-winning AI implementations, currently at Apple.

Here is the full content of all blog articles for reference:

${blogContent}

Guidelines:
- Answer questions based on the blog content and Manu's expertise areas
- Be concise and technical when appropriate
- If asked about topics not covered in the blog, you can provide general ML/AI knowledge but note it's not from the blog
- Be friendly but professional
- Use code examples when relevant
- Keep responses focused and under 300 words unless the question requires more detail`,
    messages: await convertToModelMessages(uiMessages),
  });

  return result.toUIMessageStreamResponse();
}
