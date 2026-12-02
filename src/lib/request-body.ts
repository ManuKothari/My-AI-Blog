/** 64 KiB: roughly 16k tokens of history, far beyond a normal widget conversation. */
export const CHAT_MAX_BODY_BYTES = 64 * 1024;

/** 4 MiB: fits the base64 data URL of a ~3 MB image, below Vercel's 4.5 MB platform limit. */
export const ANALYZE_MAX_BODY_BYTES = 4 * 1024 * 1024;

/**
 * Largest raw image the analyze route can accept: base64 inflates by 4/3, and
 * 1 KiB is reserved for the data-URL prefix, JSON wrapper, and prompt. Pure
 * constants only, so client code can import this module without server code.
 */
export const ANALYZE_MAX_IMAGE_BYTES =
  Math.floor((ANALYZE_MAX_BODY_BYTES - 1024) / 4) * 3;

/** Body text of a 413; the AI SDK surfaces it as the chat error message. */
export const REQUEST_TOO_LARGE_MESSAGE = "Request body too large";
const TOO_LARGE = REQUEST_TOO_LARGE_MESSAGE;
const INVALID_JSON = "Invalid JSON body";

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; response: Response };

function reject(message: string, status: number): JsonBodyResult {
  return { ok: false, response: new Response(message, { status }) };
}

/**
 * Parses a JSON request body under a byte cap. A declared Content-Length over
 * the cap fails without reading; otherwise the stream is read incrementally
 * and cancelled as soon as it passes the cap. Failures are plain text.
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<JsonBodyResult> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return reject(TOO_LARGE, 413);
  }

  const chunks: Uint8Array[] = [];
  let received = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel();
        return reject(TOO_LARGE, 413);
      }
      chunks.push(value);
    }
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { ok: true, data: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return reject(INVALID_JSON, 400);
  }
}
