import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Apple touch icon: the `›_` prompt mark, drawn as SVG paths to match `icon.svg`. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#0a0a0a",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path
            d="M9 9.5 17 16 9 22.5"
            fill="none"
            stroke="#34d399"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="18.5" y="21" width="7" height="3" rx="1.5" fill="#34d399" />
        </svg>
      </div>
    ),
    size,
  );
}
