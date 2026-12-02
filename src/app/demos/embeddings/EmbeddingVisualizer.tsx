"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";

type Point = {
  slug: string;
  title: string;
  tags: string[];
  x: number;
  y: number;
};

const TAG_COLORS: Record<string, string> = {
  rag: "#3b82f6",
  gemini: "#10b981",
  multimodal: "#8b5cf6",
  "vector search": "#f59e0b",
  tutorial: "#ef4444",
};

function getTagColor(tags: string[]): string {
  for (const tag of tags) {
    const color = TAG_COLORS[tag.toLowerCase()];
    if (color) return color;
  }
  return "#6b7280";
}

export default function EmbeddingVisualizer() {
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<Point | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/embeddings")
      .then(async (r) => {
        const data = await r.json().catch(() => null);
        if (!r.ok || !data || data.error || !Array.isArray(data)) {
          throw new Error("embeddings unavailable");
        }
        setPoints(data);
      })
      .catch(() =>
        setError(
          "The embedding map could not be generated right now. Please try again in a few minutes.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || points.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = 60;

    ctx.clearRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = "rgba(127, 127, 127, 0.1)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = padding + (i / 4) * (w - 2 * padding);
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, h - padding);
      ctx.stroke();

      const y = padding + (i / 4) * (h - 2 * padding);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(w - padding, y);
      ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = "rgba(127, 127, 127, 0.6)";
    ctx.font = "11px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("PC1", w / 2, h - 15);
    ctx.save();
    ctx.translate(15, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("PC2", 0, 0);
    ctx.restore();

    // Points
    for (const point of points) {
      const px = padding + ((point.x + 1) / 2) * (w - 2 * padding);
      const py = padding + ((1 - (point.y + 1) / 2)) * (h - 2 * padding);
      const color = getTagColor(point.tags);
      const isHovered = hoveredPoint?.slug === point.slug;

      ctx.beginPath();
      ctx.arc(px, py, isHovered ? 10 : 7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = isHovered ? "#fff" : "rgba(255,255,255,0.3)";
      ctx.lineWidth = isHovered ? 3 : 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = "rgba(127, 127, 127, 0.9)";
      ctx.font = isHovered ? "bold 12px system-ui" : "11px system-ui";
      ctx.textAlign = "center";
      const label =
        point.title.length > 35
          ? point.title.slice(0, 35) + "..."
          : point.title;
      ctx.fillText(label, px, py - 14);
    }
  }, [points, hoveredPoint]);

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const padding = 60;

    let closest: Point | null = null;
    let minDist = Infinity;

    for (const point of points) {
      const px = padding + ((point.x + 1) / 2) * (w - 2 * padding);
      const py = padding + ((1 - (point.y + 1) / 2)) * (h - 2 * padding);
      const dist = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);
      if (dist < 20 && dist < minDist) {
        closest = point;
        minDist = dist;
      }
    }
    setHoveredPoint(closest);
  }

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-muted">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm">Generating embeddings...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 text-sm mb-2">
            {error}
          </p>
          <p className="text-xs text-subtle">
            The rest of the site is unaffected.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-4">
      <div className="border border-border rounded-xl overflow-hidden bg-zinc-950">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredPoint(null)}
          className="w-full h-96 cursor-crosshair"
        />
      </div>

      {hoveredPoint && (
        <div className="p-4 border border-border rounded-lg bg-surface">
          <Link
            href={`/blog/${hoveredPoint.slug}`}
            className="font-medium text-accent hover:underline"
          >
            {hoveredPoint.title}
          </Link>
          <div className="flex gap-2 mt-1">
            {hoveredPoint.tags.map((t) => (
              <span
                key={t}
                className="text-xs px-2 py-0.5 rounded-full border border-border"
              >
                #{t}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 text-xs">
        {Object.entries(TAG_COLORS).map(([tag, color]) => (
          <span key={tag} className="flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-full"
              style={{ background: color }}
            />
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
