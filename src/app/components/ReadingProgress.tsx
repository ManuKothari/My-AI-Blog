"use client";

import { useEffect, useState } from "react";

/**
 * Thin accent bar flush under the sticky header (`top-16`). It sits on `z-30`,
 * below the header's `z-40` layer, so the open mobile menu covers it. Progress
 * scales from the left edge, a compositor-only change.
 */
export default function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function onScroll() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className="fixed left-0 top-16 z-30 h-0.5 w-full origin-left bg-accent transition-transform duration-150"
      style={{ transform: `scaleX(${progress})` }}
      role="progressbar"
      aria-valuenow={Math.round(progress * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Reading progress"
    />
  );
}
