import Link from "next/link";

export default function NotFound() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-24 text-center">
      <h1 className="text-6xl font-bold mb-4">404</h1>
      <p className="text-xl text-zinc-600 dark:text-zinc-400 mb-8">
        This page doesn&apos;t exist.
      </p>
      <Link
        href="/"
        className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
      >
        &larr; Back to home
      </Link>
    </main>
  );
}
