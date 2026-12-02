import type { UIMessage } from "ai";
import { CHAT_MAX_BODY_BYTES } from "@/lib/request-body";

/** Hard cap on messages per request, independent of their size. */
export const CHAT_HISTORY_MAX_MESSAGES = 20;

/** Leaves a quarter of the server cap for the request envelope and metadata. */
export const CHAT_HISTORY_BUDGET_BYTES = Math.floor(CHAT_MAX_BODY_BYTES * 0.75);

const encoder = new TextEncoder();
const sizeOf = (message: unknown) => encoder.encode(JSON.stringify(message)).length;

/**
 * Keeps the newest messages that fit the count and byte budgets so a long
 * conversation never trips the server's body cap. The newest message always
 * survives, and the kept history begins on a user turn.
 */
export function trimHistory<M extends { role: string }>(messages: M[]): M[] {
  let start = messages.length;
  let bytes = 0;
  while (start > 0 && messages.length - start < CHAT_HISTORY_MAX_MESSAGES) {
    const next = bytes + sizeOf(messages[start - 1]);
    if (start < messages.length && next > CHAT_HISTORY_BUDGET_BYTES) break;
    bytes = next;
    start -= 1;
  }
  while (start < messages.length - 1 && messages[start].role !== "user") start += 1;
  return messages.slice(start);
}

/** `prepareSendMessagesRequest` for the chat transport: default body shape, trimmed history. */
export function prepareChatRequest({
  id,
  messages,
  body,
  trigger,
  messageId,
}: {
  id: string;
  messages: UIMessage[];
  body: Record<string, unknown> | undefined;
  trigger: "submit-message" | "regenerate-message";
  messageId: string | undefined;
}) {
  return {
    body: { ...body, id, messages: trimHistory(messages), trigger, messageId },
  };
}
