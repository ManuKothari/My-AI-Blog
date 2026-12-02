/**
 * Shared Open Graph card primitives. `ImageResponse` renders with Satori, so
 * layout is flexbox-only with inline styles, and fonts must be ttf/otf/woff
 * (not woff2): the static TTFs vendored in `src/app/fonts` serve that purpose.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ImageResponseOptions } from "next/server";
import type { PostMeta } from "@/lib/posts";
import type { SeriesNavigation } from "@/lib/post-relations";

export const OG_SIZE = { width: 1200, height: 630 } as const;

const ACCENT = "#34d399";
const MUTED = "#a1a1aa";
const TEXTURE_ROWS = 14;
const TEXTURE_COLS = 22;

type OgFonts = NonNullable<ImageResponseOptions["fonts"]>;

let fontsPromise: Promise<OgFonts> | undefined;

function readFont(file: string): Promise<Buffer> {
  return readFile(join(process.cwd(), "src/app/fonts", file));
}

/** Loads the card fonts once per process. */
export function loadOgFonts(): Promise<OgFonts> {
  fontsPromise ??= Promise.all([
    readFont("Geist-Regular.ttf"),
    readFont("Geist-SemiBold.ttf"),
    readFont("GeistMono-Regular.ttf"),
  ]).then(([regular, semiBold, mono]) => [
    { name: "Geist", data: regular, weight: 400, style: "normal" },
    { name: "Geist", data: semiBold, weight: 600, style: "normal" },
    { name: "Geist Mono", data: mono, weight: 400, style: "normal" },
  ]);
  return fontsPromise;
}

/** Shrinks long titles so they stay within three lines. */
export function titleFontSize(title: string): number {
  if (title.length <= 50) return 68;
  if (title.length <= 80) return 60;
  return 52;
}

/** Kicker above the title: series part, else first tag, else a generic label. */
export function postOgKicker(
  post: PostMeta,
  series: SeriesNavigation | null,
): string {
  if (series) return `${series.name.toUpperCase()} · PART ${series.index + 1}`;
  const tag = post.tags[0];
  return tag ? tag.toUpperCase() : "ARTICLE";
}

/** FNV-1a hash; seeds the texture so a title always renders the same card. */
function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic rows of `0`/`1` glyphs derived from the title. */
function textureRows(seed: string): string[] {
  let state = hashString(seed) || 1;
  const rows: string[] = [];
  for (let r = 0; r < TEXTURE_ROWS; r++) {
    let row = "";
    for (let c = 0; c < TEXTURE_COLS; c++) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      row += state & 1 ? "1" : "0";
    }
    rows.push(row);
  }
  return rows;
}

export function OgCard({
  kicker,
  title,
  subtitle,
  meta,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  meta?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#0a0a0a",
        color: "#ededed",
        fontFamily: "Geist",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", width: 8, height: "100%", background: ACCENT }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          top: 40,
          right: 40,
          fontFamily: "Geist Mono",
          fontSize: 34,
          lineHeight: 1.5,
          letterSpacing: 6,
          color: "#ededed",
          opacity: 0.12,
        }}
      >
        {textureRows(title).map((row, index) => (
          <div key={index} style={{ display: "flex" }}>
            {row}
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Geist Mono",
              fontSize: 28,
              letterSpacing: 3,
              color: ACCENT,
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 32,
              maxWidth: 940,
              fontSize: titleFontSize(title),
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: -1.5,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                display: "flex",
                marginTop: 24,
                maxWidth: 860,
                fontSize: 32,
                lineHeight: 1.35,
                color: MUTED,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: "Geist Mono",
            fontSize: 26,
            color: MUTED,
          }}
        >
          <div style={{ display: "flex" }}>
            <span style={{ color: ACCENT, marginRight: 12 }}>›</span>
            <span>manukothari.com</span>
          </div>
          {meta ? <div style={{ display: "flex" }}>{meta}</div> : null}
        </div>
      </div>
    </div>
  );
}
