import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "ts", "tsx", "md", "mdx"],

  /**
   * Baseline security headers for every route.
   *
   * There is deliberately no Content-Security-Policy: a nonce-based CSP forces
   * every page into dynamic rendering, which would forfeit the static output
   * this site depends on. There is also no Strict-Transport-Security override,
   * because Vercel already serves HSTS on its domains.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ];
  },

  /**
   * App-level fallback that sends www to the apex with a 308. Vercel's domain
   * redirect is the primary mechanism; this covers any gap before it applies.
   */
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.manukothari.com" }],
        destination: "https://manukothari.com/:path*",
        permanent: true,
      },
    ];
  },
};

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
  options: {
    remarkPlugins: [
      ["remark-frontmatter", ["yaml"]],
      ["remark-mdx-frontmatter", {}],
      ["remark-gfm", {}],
      // Single-dollar inline math is off: prices like "$0.003" are common here.
      ["remark-math", { singleDollarTextMath: false }],
    ],
    rehypePlugins: [
      ["rehype-slug", {}],
      ["rehype-autolink-headings", { behavior: "wrap" }],
      [
        "rehype-pretty-code",
        {
          theme: { dark: "github-dark-default", light: "github-light-default" },
          keepBackground: false,
        },
      ],
      ["rehype-katex", {}],
    ],
  },
});

export default withMDX(nextConfig);
