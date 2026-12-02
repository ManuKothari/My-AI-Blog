import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import CodeBlock from "@/app/components/CodeBlock";

export function useMDXComponents(): MDXComponents {
  return {
    a: ({ href = "", children, ...rest }) => {
      if (href.startsWith("/") || href.startsWith("#")) {
        return (
          <Link href={href} {...rest}>
            {children}
          </Link>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
          {children}
        </a>
      );
    },
    pre: CodeBlock,
    table: ({ children, ...rest }) => (
      <div
        className="table-scroll"
        role="region"
        aria-label="Scrollable table"
        tabIndex={0}
      >
        <table {...rest}>{children}</table>
      </div>
    ),
  };
}
