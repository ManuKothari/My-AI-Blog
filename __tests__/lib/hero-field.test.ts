import { describe, expect, it } from "vitest";
import {
  ALPHA_LEVELS,
  HERO_FPS,
  MAX_CELLS,
  computeGrid,
  createField,
  glyphAt,
  intensityToLevel,
  resolveMotionMode,
  sampleIntensity,
  shouldRenderFrame,
} from "@/lib/hero-field";

function layout(seed: number): string {
  const field = createField(24, 12, seed);
  let out = "";
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 24; col++) out += glyphAt(field, col, row, 0);
  }
  return out;
}

describe("resolveMotionMode truth table", () => {
  it.each([
    [{ prefersReducedMotion: false, saveData: false, documentHidden: false, inViewport: true }, "animate"],
    [{ prefersReducedMotion: true, saveData: false, documentHidden: false, inViewport: true }, "static"],
    [{ prefersReducedMotion: false, saveData: true, documentHidden: false, inViewport: true }, "static"],
    [{ prefersReducedMotion: true, saveData: false, documentHidden: true, inViewport: false }, "static"],
    [{ prefersReducedMotion: false, saveData: false, documentHidden: true, inViewport: true }, "paused"],
    [{ prefersReducedMotion: false, saveData: false, documentHidden: false, inViewport: false }, "paused"],
  ] as const)("%j resolves to %s", (input, expected) => {
    expect(resolveMotionMode(input)).toBe(expected);
  });
});

describe("computeGrid", () => {
  it("caps cells by enlarging cell size", () => {
    const grid = computeGrid(3000, 2000);

    expect(grid.cols * grid.rows).toBeLessThanOrEqual(MAX_CELLS);
    expect(grid.cellSize).toBeGreaterThan(16);
    expect(Number.isInteger(grid.cols) && Number.isInteger(grid.rows)).toBe(true);
  });

  it("keeps the default cell size when the area is small", () => {
    expect(computeGrid(320, 160)).toEqual({ cols: 20, rows: 10, cellSize: 16 });
  });

  it.each([
    [0, 100],
    [100, 0],
    [-5, -5],
  ])("returns an empty grid for non-positive sizes (%i x %i)", (w, h) => {
    const grid = computeGrid(w, h);
    expect(grid.cols).toBe(0);
    expect(grid.rows).toBe(0);
  });
});

describe("createField", () => {
  it("is deterministic for a seed", () => {
    expect(layout(7)).toBe(layout(7));
    const a = createField(10, 10, 7);
    const b = createField(10, 10, 7);
    expect(sampleIntensity(a, 3, 4, 1234)).toBe(sampleIntensity(b, 3, 4, 1234));
  });

  it("different seeds produce different glyph layouts", () => {
    expect(layout(1)).not.toBe(layout(2));
  });

  it("flips glyphs slowly rather than every frame", () => {
    const field = createField(24, 12, 3);
    let flips = 0;
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 24; col++) {
        if (glyphAt(field, col, row, 0) !== glyphAt(field, col, row, 100)) flips++;
      }
    }
    expect(flips).toBeLessThan((24 * 12) / 10);
  });
});

describe("sampleIntensity", () => {
  it("stays within zero and one", () => {
    const field = createField(30, 20, 11);
    for (let t = 0; t < 60_000; t += 5_000) {
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 30; col++) {
          const v = sampleIntensity(field, col, row, t, { col: 15, row: 10 });
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("pointer raises intensity near it relative to far cells", () => {
    const field = createField(60, 40, 5);
    const pointer = { col: 10, row: 10 };
    let near = 0;
    let far = 0;
    for (let t = 0; t < 20_000; t += 1_000) {
      near += sampleIntensity(field, 10, 10, t, pointer) - sampleIntensity(field, 10, 10, t, null);
      far += sampleIntensity(field, 55, 35, t, pointer) - sampleIntensity(field, 55, 35, t, null);
    }
    expect(near).toBeGreaterThan(0);
    expect(far).toBe(0);
  });
});

describe("shouldRenderFrame", () => {
  it("throttles to the target frame rate", () => {
    const interval = 1000 / HERO_FPS;

    expect(shouldRenderFrame(interval - 1, 0, HERO_FPS)).toBe(false);
    expect(shouldRenderFrame(interval, 0, HERO_FPS)).toBe(true);
    expect(shouldRenderFrame(1000, 990, HERO_FPS)).toBe(false);
  });
});

describe("intensityToLevel", () => {
  it.each([
    [0, 0],
    [1, ALPHA_LEVELS - 1],
    [0.5, Math.floor(0.5 * ALPHA_LEVELS)],
    [-0.4, 0],
    [3, ALPHA_LEVELS - 1],
  ])("quantizes and clamps %f to level %i", (intensity, level) => {
    expect(intensityToLevel(intensity, ALPHA_LEVELS)).toBe(level);
  });
});
