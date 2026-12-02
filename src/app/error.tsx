"use client";

import { useEffect } from "react";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-24">
      <p className="kicker">Error</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted">
        An unexpected error occurred. Trying again often clears it.
      </p>
      {error.digest ? (
        <p className="mt-4 font-mono text-sm text-subtle">
          digest: {error.digest}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="mt-8 rounded-md bg-accent px-5 py-2 font-medium text-accent-contrast transition-colors hover:bg-accent/90"
      >
        Try again
      </button>
    </main>
  );
}
