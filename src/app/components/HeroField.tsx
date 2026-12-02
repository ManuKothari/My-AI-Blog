"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import {
  ALPHA_LEVELS,
  HERO_FPS,
  computeGrid,
  createField,
  glyphAt,
  intensityToLevel,
  resolveMotionMode,
  sampleIntensity,
  shouldRenderFrame,
  type HeroFieldState,
} from "@/lib/hero-field";

const FIELD_SEED = 20260520;
const MAX_DPR = 2;
const MIN_ALPHA = 0.06;
const MAX_ALPHA = 0.45;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const COARSE_POINTER_QUERY = "(pointer: coarse)";

type NetworkInformationLike = { saveData?: boolean };

function readSaveData(): boolean {
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
  return connection?.saveData === true;
}

function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/**
 * Pre-renders every glyph at every alpha level into one atlas so a frame is
 * a handful of `drawImage` blits. The top level uses the accent color.
 */
function buildAtlas(tilePx: number): HTMLCanvasElement | null {
  const atlas = document.createElement("canvas");
  atlas.width = tilePx * ALPHA_LEVELS;
  atlas.height = tilePx * 2;
  const ctx = atlas.getContext("2d");
  if (!ctx) return null;

  const base = cssVar("--hero-glyph", "#71717a");
  const accent = cssVar("--accent", "#34d399");
  const family = cssVar("--font-geist-mono", "ui-monospace, monospace");
  ctx.font = `${Math.round(tilePx * 0.7)}px ${family}, ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let glyph = 0; glyph < 2; glyph++) {
    for (let level = 0; level < ALPHA_LEVELS; level++) {
      const t = level / (ALPHA_LEVELS - 1);
      ctx.globalAlpha = MIN_ALPHA + (MAX_ALPHA - MIN_ALPHA) * t;
      ctx.fillStyle = level === ALPHA_LEVELS - 1 ? accent : base;
      ctx.fillText(
        String(glyph),
        level * tilePx + tilePx / 2,
        glyph * tilePx + tilePx / 2,
      );
    }
  }
  return atlas;
}

/**
 * Canvas "binary latent field". Starts after idle, caps at 30 fps and DPR 2,
 * pauses offscreen or in a hidden tab, and draws exactly one static frame
 * under reduced motion or Save-Data.
 */
export default function HeroField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedQuery = window.matchMedia(REDUCED_MOTION_QUERY);
    const coarse = window.matchMedia(COARSE_POINTER_QUERY).matches;
    const inputs = {
      prefersReducedMotion: reducedQuery.matches,
      saveData: readSaveData(),
      documentHidden: document.visibilityState === "hidden",
      inViewport: true,
    };

    let cssCell = 16;
    let tilePx = 16;
    let grid = { cols: 0, rows: 0 };
    let field: HeroFieldState | null = null;
    let atlas: HTMLCanvasElement | null = null;
    let drawn = new Uint8Array(0);
    const pointer = { col: -100, row: -100 };
    let hasPointer = false;
    let frame = 0;
    let lastFrame = -Infinity;
    let started = false;
    let disposed = false;

    /** Draws changed cells only; `force` redraws everything. */
    function drawFrame(timeMs: number, force: boolean) {
      if (!ctx || !field || !atlas) return;
      const live = resolveMotionMode(inputs) === "animate";
      if (live && coarse) {
        pointer.col = grid.cols * (0.6 + 0.3 * Math.cos(timeMs * 0.0004));
        pointer.row = grid.rows * (0.5 + 0.3 * Math.sin(timeMs * 0.0003));
      }
      const active = live && (coarse || hasPointer) ? pointer : null;
      const time = live ? timeMs : 0;

      for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
          const glyph = glyphAt(field, col, row, time) === "1" ? 1 : 0;
          const level = intensityToLevel(
            sampleIntensity(field, col, row, time, active),
            ALPHA_LEVELS,
          );
          const code = glyph * ALPHA_LEVELS + level + 1;
          const index = row * grid.cols + col;
          if (!force && drawn[index] === code) continue;
          drawn[index] = code;
          const x = col * tilePx;
          const y = row * tilePx;
          ctx.clearRect(x, y, tilePx, tilePx);
          ctx.drawImage(atlas, level * tilePx, glyph * tilePx, tilePx, tilePx, x, y, tilePx, tilePx);
        }
      }
    }

    function tick(now: number) {
      frame = 0;
      if (resolveMotionMode(inputs) !== "animate") return;
      if (shouldRenderFrame(now, lastFrame, HERO_FPS)) {
        lastFrame = now;
        drawFrame(now, false);
      }
      scheduleLoop();
    }

    function scheduleLoop() {
      if (frame === 0) frame = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
    }

    /** Re-evaluates the motion mode: loop, one static frame, or stopped. */
    function applyMode() {
      if (!started || !field) return;
      const mode = resolveMotionMode(inputs);
      stopLoop();
      if (mode === "animate") scheduleLoop();
      else if (mode === "static") drawFrame(0, true);
    }

    function resize(width: number, height: number) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const next = computeGrid(width, height);
      cssCell = next.cellSize;
      const nextTile = Math.max(1, Math.round(cssCell * dpr));
      canvas.width = Math.max(1, Math.round(next.cols * nextTile));
      canvas.height = Math.max(1, Math.round(next.rows * nextTile));
      if (nextTile !== tilePx || !atlas) {
        tilePx = nextTile;
        atlas = buildAtlas(tilePx);
      }
      grid = next;
      field = createField(grid.cols, grid.rows, FIELD_SEED);
      drawn = new Uint8Array(grid.cols * grid.rows);
      if (resolveMotionMode(inputs) !== "paused") drawFrame(0, true);
      applyMode();
    }

    const onReducedChange = (event: { matches: boolean }) => {
      inputs.prefersReducedMotion = event.matches;
      applyMode();
    };
    const onVisibility = () => {
      inputs.documentHidden = document.visibilityState === "hidden";
      applyMode();
    };
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.col = (event.clientX - rect.left) / cssCell;
      pointer.row = (event.clientY - rect.top) / cssCell;
      hasPointer = true;
    };

    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    function start() {
      if (disposed) return;
      started = true;
      reducedQuery.addEventListener("change", onReducedChange);
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("pointermove", onPointerMove, { passive: true });

      intersectionObserver = new IntersectionObserver((entries) => {
        const latest = entries[entries.length - 1];
        if (!latest) return;
        inputs.inViewport = latest.isIntersecting;
        applyMode();
      });
      intersectionObserver.observe(canvas!);

      resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[entries.length - 1]?.contentRect;
        if (rect) resize(rect.width, rect.height);
      });
      resizeObserver.observe(canvas!);
    }

    let idleHandle: number | ReturnType<typeof setTimeout>;
    const hasIdle = typeof window.requestIdleCallback === "function";
    if (hasIdle) idleHandle = window.requestIdleCallback(start);
    else idleHandle = setTimeout(start, 200);

    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(idleHandle as number);
      else clearTimeout(idleHandle as ReturnType<typeof setTimeout>);
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      reducedQuery.removeEventListener("change", onReducedChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
    };
    // The theme changes the atlas colors, so the whole setup reruns with it.
  }, [resolvedTheme]);

  return <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />;
}
