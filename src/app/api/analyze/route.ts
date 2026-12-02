import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { ANALYZE_MAX_BODY_BYTES, readJsonBody } from "@/lib/request-body";

export async function POST(req: Request) {
  const body = await readJsonBody(req, ANALYZE_MAX_BODY_BYTES);
  if (!body.ok) return body.response;
  const { image, prompt } = (body.data ?? {}) as { image?: unknown; prompt?: string };

  if (!image || typeof image !== "string") {
    return new Response("Missing image data", { status: 400 });
  }

  const userPrompt =
    prompt || "Analyze this image in detail. Describe what you see, identify key elements, and provide any relevant technical observations.";

  const result = streamText({
    model: google("gemini-2.5-flash"),
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            image,
          },
          {
            type: "text",
            text: userPrompt,
          },
        ],
      },
    ],
  });

  return result.toTextStreamResponse();
}
