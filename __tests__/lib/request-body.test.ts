// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readJsonBody } from "@/lib/request-body";

const LIMIT = 100;
/** Bytes added around the payload by `{"a":""}`. */
const JSON_OVERHEAD = 8;

function postRequest(body: BodyInit, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    body,
    headers,
    duplex: "half",
  } as RequestInit);
}

describe("readJsonBody", () => {
  it("rejects an oversized Content-Length without reading the body", async () => {
    let pulls = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(1));
      },
    });
    const request = postRequest(stream, {
      "content-length": String(LIMIT + 1),
    });
    // Streams prime their queue on construction; only later pulls mean reading.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const pullsBeforeRead = pulls;

    const result = await readJsonBody(request, LIMIT);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(413);
      expect(await result.response.text()).toBe("Request body too large");
    }
    expect(pulls).toBe(pullsBeforeRead);
  });

  it("rejects a streamed body that passes the limit without Content-Length", async () => {
    const chunk = new TextEncoder().encode("x".repeat(60));
    let chunksSent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksSent += 1;
        controller.enqueue(chunk);
        if (chunksSent >= 50) controller.close();
      },
    });

    const result = await readJsonBody(postRequest(stream), LIMIT);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
    expect(chunksSent).toBeLessThan(50);
  });

  it("accepts a body exactly at the limit", async () => {
    const text = JSON.stringify({ a: "x".repeat(LIMIT - JSON_OVERHEAD) });
    expect(new TextEncoder().encode(text).length).toBe(LIMIT);

    const result = await readJsonBody(postRequest(text), LIMIT);

    expect(result).toEqual({ ok: true, data: { a: "x".repeat(LIMIT - JSON_OVERHEAD) } });
  });

  it("answers malformed JSON with 400", async () => {
    const result = await readJsonBody(postRequest("{not json"), LIMIT);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
      expect(await result.response.text()).toBe("Invalid JSON body");
    }
  });
});
