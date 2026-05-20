import { streamText } from "ai";
import { google } from "@ai-sdk/google";

export async function POST(req: Request) {
  const { image, prompt } = await req.json();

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
