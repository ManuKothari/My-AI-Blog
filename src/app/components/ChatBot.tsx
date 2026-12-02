"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

/** Loaded on first open; `ssr: false` keeps the AI SDK out of server HTML and initial JS. */
const ChatPanel = dynamic(() => import("./ChatPanel"), { ssr: false });

const prefetchPanel = () => {
  void import("./ChatPanel");
};

/** Floating launcher for the chat assistant; the panel itself loads lazily. */
export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  function toggle() {
    setIsOpen(!isOpen);
    setHasOpened(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        onPointerEnter={prefetchPanel}
        onFocus={prefetchPanel}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-lg transition-opacity hover:opacity-90"
        aria-label={isOpen ? "Close chat" : "Ask Manu's AI"}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden="true">
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M10 2c-2.236 0-4.43.18-6.57.524C1.993 2.755 1 3.925 1 5.261v4.478c0 1.336.993 2.506 2.43 2.737.271.044.544.08.82.113l2.333 4.666a.75.75 0 001.334 0L10.25 12.6l.57-.011c2.236 0 4.43-.18 6.57-.524C18.007 11.834 19 10.664 19 9.328V5.261c0-1.336-.993-2.506-2.43-2.737A41.733 41.733 0 0010 2z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </button>

      {hasOpened && <ChatPanel open={isOpen} />}
    </>
  );
}
