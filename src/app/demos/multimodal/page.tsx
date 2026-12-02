import JsonLd from "../../components/JsonLd";
import PageHeader from "../../components/PageHeader";
import MultimodalDemo from "./MultimodalDemo";
import { breadcrumbSchema } from "@/lib/json-ld";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Multimodal AI Demo",
  description:
    "Upload an image and watch Gemini analyze it in real time. A live demonstration of multimodal AI capabilities.",
  path: "/demos/multimodal",
});

export default function MultimodalDemoPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker="Live Demo"
        title="Multimodal AI Analysis"
        description="Upload an image and watch Gemini 2.5 Flash analyze it in real time. This demo uses the Vercel AI SDK for streaming and the Google Generative AI provider."
      />
      <MultimodalDemo />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Demos", path: "/demos" },
          { name: "Multimodal AI Analysis", path: "/demos/multimodal" },
        ])}
      />
    </main>
  );
}
