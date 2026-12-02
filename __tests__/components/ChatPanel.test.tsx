import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { REQUEST_TOO_LARGE_MESSAGE } from "@/lib/request-body";

type ChatState = {
  messages: unknown[];
  status: "ready" | "submitted" | "streaming" | "error";
  error: Error | undefined;
};

const chat = vi.hoisted(() => ({
  state: { messages: [], status: "ready", error: undefined } as ChatState,
  options: undefined as { transport?: unknown } | undefined,
  sendMessage: vi.fn(),
  setMessages: vi.fn(),
  clearError: vi.fn(),
  stop: vi.fn(),
}));

vi.mock("@ai-sdk/react", () => ({
  useChat: (options: { transport?: unknown }) => {
    chat.options = options;
    return {
      ...chat.state,
      sendMessage: chat.sendMessage,
      setMessages: chat.setMessages,
      clearError: chat.clearError,
      stop: chat.stop,
    };
  },
}));

import { DefaultChatTransport, type UIMessage } from "ai";
import ChatPanel from "@/app/components/ChatPanel";
import { CHAT_HISTORY_MAX_MESSAGES } from "@/lib/chat-history";

const userMessage = {
  id: "1",
  role: "user",
  parts: [{ type: "text", text: "hello" }],
};
const assistantMessage = (text: string) => ({
  id: "2",
  role: "assistant",
  parts: [{ type: "text", text }],
});

function setChat(state: Partial<ChatState>) {
  chat.state = { messages: [], status: "ready", error: undefined, ...state };
}

function type(value: string) {
  fireEvent.change(screen.getByLabelText("Message"), { target: { value } });
}

const sendButton = () => screen.getByRole("button", { name: "Send" });
const submit = () => fireEvent.submit(screen.getByLabelText("Message").closest("form")!);

beforeEach(() => {
  setChat({});
  chat.sendMessage.mockReset();
  chat.setMessages.mockReset();
  chat.clearError.mockReset();
  chat.stop.mockReset();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
  Element.prototype.scrollIntoView = vi.fn();
});

describe("ChatPanel wiring", () => {
  it("caps the message input at 2000 characters", () => {
    render(<ChatPanel open />);

    expect(screen.getByLabelText("Message").getAttribute("maxlength")).toBe("2000");
  });

  it("passes useChat a DefaultChatTransport", () => {
    render(<ChatPanel open />);

    expect(chat.options?.transport).toBeInstanceOf(DefaultChatTransport);
  });

  it("the transport trims a long history in the request body it sends", async () => {
    render(<ChatPanel open />);
    const transport = chat.options?.transport as DefaultChatTransport<UIMessage>;
    const history: UIMessage[] = Array.from({ length: 25 }, (_, i) => ({
      id: String(i),
      role: i % 2 === 0 ? "user" : "assistant",
      parts: [{ type: "text", text: `m${i}` }],
    }));
    const fetchMock = vi.fn(async () => new Response("", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    try {
      await transport.sendMessages({
        chatId: "c",
        messages: history,
        trigger: "submit-message",
        messageId: undefined,
        abortSignal: undefined,
      });
    } finally {
      vi.unstubAllGlobals();
    }

    const init = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const sent = JSON.parse(init[1].body as string) as { messages: UIMessage[] };
    expect(sent.messages.length).toBeLessThanOrEqual(CHAT_HISTORY_MAX_MESSAGES);
    expect(sent.messages.at(-1)?.id).toBe("24");
    expect(sent.messages[0].role).toBe("user");
  });
});

describe("ChatPanel sending", () => {
  it.each(["", "   ", "\n\t "])("never sends blank input %j", (value) => {
    render(<ChatPanel open />);
    type(value);
    submit();

    expect(chat.sendMessage).not.toHaveBeenCalled();
    expect((sendButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it("sends trimmed text and clears the input", () => {
    render(<ChatPanel open />);
    type("  what is RAG?  ");
    submit();

    expect(chat.sendMessage).toHaveBeenCalledExactlyOnceWith({ text: "what is RAG?" });
    expect((screen.getByLabelText("Message") as HTMLInputElement).value).toBe("");
  });

  it.each(["submitted", "streaming"] as const)(
    "does not send while status is %s",
    (status) => {
      setChat({ status, messages: [userMessage] });
      render(<ChatPanel open />);
      type("another question");
      submit();

      expect(chat.sendMessage).not.toHaveBeenCalled();
      expect((screen.getByLabelText("Message") as HTMLInputElement).disabled).toBe(true);
      expect((sendButton() as HTMLButtonElement).disabled).toBe(true);
    },
  );
});

describe("ChatPanel suggestions", () => {
  it("sends the suggestion text when ready", () => {
    render(<ChatPanel open />);
    fireEvent.click(screen.getByRole("button", { name: /cosine similarity/ }));

    expect(chat.sendMessage).toHaveBeenCalledExactlyOnceWith({
      text: "Explain cosine similarity search",
    });
  });

  it("disables suggestions while busy", () => {
    setChat({ status: "submitted" });
    render(<ChatPanel open />);
    const suggestion = screen.getByRole("button", { name: /cosine similarity/ });

    expect((suggestion as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(suggestion);
    expect(chat.sendMessage).not.toHaveBeenCalled();
  });
});

describe("ChatPanel thinking indicator", () => {
  it("shows Thinking while the request is submitted", () => {
    setChat({ status: "submitted", messages: [userMessage] });
    render(<ChatPanel open />);
    expect(screen.getByText("Thinking…")).toBeTruthy();
  });

  it("shows Thinking while streaming before any assistant text arrives", () => {
    setChat({ status: "streaming", messages: [userMessage, assistantMessage("")] });
    render(<ChatPanel open />);
    expect(screen.getByText("Thinking…")).toBeTruthy();
  });

  it("hides Thinking once assistant text is streaming", () => {
    setChat({
      status: "streaming",
      messages: [userMessage, assistantMessage("RAG retrieves")],
    });
    render(<ChatPanel open />);
    expect(screen.queryByText("Thinking…")).toBeNull();
  });

  it("hides Thinking when idle", () => {
    setChat({ messages: [userMessage, assistantMessage("done")] });
    render(<ChatPanel open />);
    expect(screen.queryByText("Thinking…")).toBeNull();
  });
});

describe("ChatPanel errors", () => {
  it("shows a generic retry message for a failed request", () => {
    setChat({ status: "error", error: new Error("boom"), messages: [userMessage] });
    render(<ChatPanel open />);

    expect(screen.getByRole("status").textContent).toMatch(/try again/i);
  });

  it("explains a 413 as a too-long conversation, not a too-long message", () => {
    setChat({
      status: "error",
      error: new Error(REQUEST_TOO_LARGE_MESSAGE),
      messages: [userMessage],
    });
    render(<ChatPanel open />);

    const text = screen.getByRole("status").textContent ?? "";
    expect(text).toMatch(/new chat/i);
    expect(text).not.toMatch(/shorter message/i);
  });
});

describe("ChatPanel new chat", () => {
  it("is absent for an empty conversation", () => {
    render(<ChatPanel open />);
    expect(screen.queryByRole("button", { name: "New chat" })).toBeNull();
  });

  it("stops the stream and clears messages and the error", () => {
    setChat({ messages: [userMessage, assistantMessage("hi")] });
    render(<ChatPanel open />);
    fireEvent.click(screen.getByRole("button", { name: "New chat" }));

    expect(chat.stop).toHaveBeenCalled();
    expect(chat.setMessages).toHaveBeenCalledWith([]);
    expect(chat.clearError).toHaveBeenCalled();
  });
});
