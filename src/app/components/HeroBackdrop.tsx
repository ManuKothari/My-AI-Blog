"use client";

import dynamic from "next/dynamic";

/** The canvas ships in its own chunk and never renders on the server. */
const HeroField = dynamic(() => import("./HeroField"), { ssr: false });

/**
 * Decorative hero layer. The server renders only the CSS dot grid; the canvas
 * attaches after idle. The mask fades glyphs away from the text column.
 */
export default function HeroBackdrop() {
  const mask = "linear-gradient(to right, rgba(0,0,0,0.12) 0%, #000 70%)";
  return (
    <div
      aria-hidden="true"
      className="hero-fallback pointer-events-none absolute inset-0 overflow-hidden"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      <HeroField />
    </div>
  );
}
