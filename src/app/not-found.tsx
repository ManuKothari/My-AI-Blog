import Link from "next/link";

const links = [
  { href: "/blog", label: "Writing" },
  { href: "/blog/tags", label: "Topics" },
  { href: "/projects", label: "Projects" },
];

export default function NotFound() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-24">
      <p className="kicker">404</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">
        Page not found
      </h1>
      <pre
        className="mt-8 max-w-xl overflow-x-auto rounded-lg border border-border bg-surface p-5 font-mono text-sm"
      >
        <span className="text-subtle">$ </span>cd ./this-page
        {"\n"}
        <span className="text-muted">cd: no such file or directory</span>
      </pre>
      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-medium">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="text-accent underline-offset-4 hover:underline">
              {label} &rarr;
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted">
        Press{" "}
        <kbd className="rounded border border-border px-1.5 py-0.5 font-mono">
          ⌘K
        </kbd>{" "}
        to search.
      </p>
    </main>
  );
}
