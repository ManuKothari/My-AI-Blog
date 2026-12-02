/**
 * Pure simulation behind the hero "binary latent field": a grid of 0/1 glyphs
 * whose brightness follows drifting low-frequency noise plus a pointer
 * spotlight. No DOM access, no per-call allocation in the sampling paths.
 */

export const HERO_FPS = 30;
export const MAX_CELLS = 2400;
export const ALPHA_LEVELS = 8;

const DEFAULT_CELL_SIZE = 16;
const POINTER_RADIUS_CELLS = 8;
const POINTER_GAIN = 0.6;
/** Glyph phase advance per millisecond; about one full cycle per 20 seconds. */
const FLIP_RATE = 0.00005;

export type MotionMode = "animate" | "static" | "paused";

export type HeroFieldState = {
  cols: number;
  rows: number;
  /** Per-cell glyph phase in [0, 1). */
  phase: Float32Array;
  /** Per-cell fraction of the cycle spent showing "0". */
  threshold: Float32Array;
  /** Per-cell brightness jitter phase in radians. */
  jitter: Float32Array;
  /** Phase offsets of the two drifting noise layers. */
  layerA: number;
  layerB: number;
};

/** Small, fast, seedable PRNG (mulberry32). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Reduced motion and Save-Data render one frame; a hidden tab or offscreen
 * canvas pauses the loop; otherwise the field animates.
 */
export function resolveMotionMode(input: {
  prefersReducedMotion: boolean;
  saveData: boolean;
  documentHidden: boolean;
  inViewport: boolean;
}): MotionMode {
  if (input.prefersReducedMotion || input.saveData) return "static";
  if (input.documentHidden || !input.inViewport) return "paused";
  return "animate";
}

/** Fits a glyph grid to the canvas, enlarging cells until the cell budget holds. */
export function computeGrid(
  width: number,
  height: number,
  { cellSize = DEFAULT_CELL_SIZE, maxCells = MAX_CELLS } = {},
): { cols: number; rows: number; cellSize: number } {
  if (!(width > 0) || !(height > 0)) return { cols: 0, rows: 0, cellSize };
  let size = cellSize;
  let cols = Math.floor(width / size);
  let rows = Math.floor(height / size);
  while (cols * rows > maxCells) {
    size += 1;
    cols = Math.floor(width / size);
    rows = Math.floor(height / size);
  }
  return { cols, rows, cellSize: size };
}

/** Builds deterministic per-cell parameters for a seed. */
export function createField(
  cols: number,
  rows: number,
  seed: number,
): HeroFieldState {
  const random = mulberry32(seed);
  const count = Math.max(0, cols * rows);
  const phase = new Float32Array(count);
  const threshold = new Float32Array(count);
  const jitter = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    phase[i] = random();
    threshold[i] = 0.3 + random() * 0.4;
    jitter[i] = random() * Math.PI * 2;
  }
  return {
    cols,
    rows,
    phase,
    threshold,
    jitter,
    layerA: random() * Math.PI * 2,
    layerB: random() * Math.PI * 2,
  };
}

/** Brightness of one cell in [0, 1] at a point in time. */
export function sampleIntensity(
  field: HeroFieldState,
  col: number,
  row: number,
  timeMs: number,
  pointer?: { col: number; row: number } | null,
): number {
  const a = Math.sin(col * 0.21 + row * 0.13 + timeMs * 0.00035 + field.layerA);
  const b = Math.sin(col * 0.07 - row * 0.19 - timeMs * 0.00025 + field.layerB);
  const j = Math.sin(field.jitter[row * field.cols + col] + timeMs * 0.0008);
  let value = 0.45 + 0.25 * a + 0.2 * b + 0.06 * j;

  if (pointer) {
    const dx = col - pointer.col;
    const dy = row - pointer.row;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < POINTER_RADIUS_CELLS) {
      const falloff = 1 - distance / POINTER_RADIUS_CELLS;
      value += POINTER_GAIN * falloff * falloff;
    }
  }
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** The glyph a cell shows; it flips only when its phase crosses its threshold. */
export function glyphAt(
  field: HeroFieldState,
  col: number,
  row: number,
  timeMs: number,
): "0" | "1" {
  const i = row * field.cols + col;
  const cycle = (field.phase[i] + timeMs * FLIP_RATE) % 1;
  return cycle < field.threshold[i] ? "0" : "1";
}

/** True once a full frame interval has elapsed since the last drawn frame. */
export function shouldRenderFrame(
  nowMs: number,
  lastMs: number,
  fps: number,
): boolean {
  return nowMs - lastMs >= 1000 / fps;
}

/** Quantizes an intensity in [0, 1] to a level in [0, levels - 1]. */
export function intensityToLevel(intensity: number, levels: number): number {
  const level = Math.floor(intensity * levels);
  return level < 0 ? 0 : level > levels - 1 ? levels - 1 : level;
}
