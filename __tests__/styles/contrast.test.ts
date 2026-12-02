// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("../../src/app/globals.css", import.meta.url),
  "utf8",
);

/** Extracts `--name: #hex;` declarations from the first block opened by `selector`. */
function readTokens(selector: string): Record<string, string> {
  const start = css.indexOf(selector + " {");
  if (start === -1) return {};
  const end = css.indexOf("}", start);
  const block = css.slice(start, end);
  const tokens: Record<string, string> = {};
  for (const match of block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS: [string, string][] = [
  ["foreground", "background"],
  ["foreground", "surface"],
  ["muted", "background"],
  ["muted", "surface"],
  ["subtle", "background"],
  ["subtle", "surface"],
  ["accent", "background"],
  ["accent", "surface"],
  ["foreground", "code-bg"],
  ["accent-contrast", "accent"],
];

describe("design tokens", () => {
  describe.each([
    ["light", ":root"],
    ["dark", ".dark"],
  ])("%s theme", (_name, selector) => {
    const tokens = readTokens(selector);

    it.each(PAIRS)("text tokens meet WCAG AA: %s on %s", (fg, bg) => {
      expect(tokens[fg], "--" + fg + " is defined").toBeDefined();
      expect(tokens[bg], "--" + bg + " is defined").toBeDefined();
      expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5);
    });
  });
});
