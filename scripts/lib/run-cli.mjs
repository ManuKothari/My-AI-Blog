import { pathToFileURL } from "node:url";

/**
 * Runs `main(argv)` only when the calling module is the process entry point,
 * so importing a script stays free of side effects.
 * @param {string} metaUrl The caller's `import.meta.url`.
 * @param {(argv: string[]) => Promise<number>} main Resolves to the exit code.
 * @returns {Promise<void> | undefined} Settles once the exit code is set; undefined when not the entry point.
 */
export function runIfMain(metaUrl, main) {
  if (!process.argv[1] || metaUrl !== pathToFileURL(process.argv[1]).href) return undefined;
  return main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    },
  );
}
