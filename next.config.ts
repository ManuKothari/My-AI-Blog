import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "ts", "tsx", "md", "mdx"],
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
