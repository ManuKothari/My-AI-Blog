import { describe, expect, it } from "vitest";
import {
  CHAT_HISTORY_BUDGET_BYTES,
  CHAT_HISTORY_MAX_MESSAGES,
  prepareChatRequest,
  trimHistory,
} from "@/lib/chat-history";
import { CHAT_MAX_BODY_BYTES } from "@/lib/request-body";

type Msg = { id: string; role: "user" | "assistant"; parts: { type: "text"; text: string }[] };

const msg = (id: number, role: Msg["role"], text = "hi"): Msg => ({
  id: String(id),
  role,
  parts: [{ type: "text", text }],
});

/** Alternating user/assistant turns, oldest first, ending on a user message. */
const conversation = (count: number, text = "hi"): Msg[] =>
  Array.from({ length: count }, (_, i) =>
    msg(i, (count - 1 - i) % 2 === 0 ? "user" : "assistant", text),
  );

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

describe("trimHistory", () => {
  it("returns a short conversation unchanged", () => {
    const messages = conversation(3);
    expect(trimHistory(messages)).toEqual(messages);
  });

  it("keeps only the newest messages once the count limit is passed", () => {
    const messages = conversation(CHAT_HISTORY_MAX_MESSAGES + 6);
    const trimmed = trimHistory(messages);

    expect(trimmed.length).toBeLessThanOrEqual(CHAT_HISTORY_MAX_MESSAGES);
    expect(trimmed.at(-1)).toBe(messages.at(-1));
  });

  it("starts the trimmed history on a user message", () => {
    const trimmed = trimHistory(conversation(CHAT_HISTORY_MAX_MESSAGES + 5));
    expect(trimmed[0].role).toBe("user");
  });

  it("drops oldest messages until the payload fits the byte budget", () => {
    const messages = conversation(10, "x".repeat(10_000));
    const trimmed = trimHistory(messages);

    expect(bytes(trimmed)).toBeLessThanOrEqual(CHAT_HISTORY_BUDGET_BYTES);
    expect(trimmed.at(-1)).toBe(messages.at(-1));
  });

  it("always keeps the newest message, even when it alone exceeds the budget", () => {
    const messages = [msg(0, "user", "x".repeat(CHAT_HISTORY_BUDGET_BYTES * 2))];
    expect(trimHistory(messages)).toEqual(messages);
  });

  it("budgets well under the server body cap", () => {
    expect(CHAT_HISTORY_BUDGET_BYTES).toBeLessThan(CHAT_MAX_BODY_BYTES);
  });
});

describe("prepareChatRequest", () => {
  it("sends the trimmed history and preserves the request metadata", () => {
    const messages = conversation(CHAT_HISTORY_MAX_MESSAGES + 4);
    const { body } = prepareChatRequest({
      id: "chat-1",
      messages,
      body: { extra: true },
      trigger: "submit-message",
      messageId: undefined,
    });

    expect(body).toMatchObject({ id: "chat-1", extra: true, trigger: "submit-message" });
    expect((body as { messages: Msg[] }).messages).toEqual(trimHistory(messages));
  });
});
