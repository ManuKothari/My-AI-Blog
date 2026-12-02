import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site";
import { OG_SIZE, OgCard, loadOgFonts } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = siteConfig.title;

export default async function Image() {
  return new ImageResponse(
    (
      <OgCard
        kicker="ML ENGINEER · RAG · LLM SYSTEMS"
        title={siteConfig.name}
        subtitle={siteConfig.tagline}
      />
    ),
    { ...OG_SIZE, fonts: await loadOgFonts() },
  );
}
