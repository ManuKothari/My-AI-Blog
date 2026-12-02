import { serializeJsonLd } from "@/lib/json-ld";

/**
 * Renders one or more JSON-LD objects as native script tags. A plain
 * `<script>` is used instead of `next/script` so the data ships in the
 * server-rendered HTML.
 */
export default function JsonLd({ data }: { data: object | object[] }) {
  const items = Array.isArray(data) ? data : [data];
  return (
    <>
      {items.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(item) }}
        />
      ))}
    </>
  );
}
