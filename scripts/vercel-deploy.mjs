#!/usr/bin/env node
/**
 * Guarded production deploy. Runs `vercel deploy --dry`, inspects the upload
 * listing for secrets, tooling, and missing build inputs, and only then (and
 * only without `--check`) requests a single production deploy.
 *
 * The directory is never linked: every command receives `--project`, and
 * `.vercel/project.json` is never read. Output names violating paths only,
 * never file contents. All effects sit behind the `deps` argument of `main`.
 */
import { execFile } from "node:child_process";
import { pathToFileURL } from "node:url";

/** Names or directories that must never appear in the upload listing. */
export const FORBIDDEN_PATTERNS = [
  "nametoken.txt",
  "package-lock.json",
  ".env*",
  ".vercel/",
  "plans/",
  "packages/",
  "__tests__/",
  "scripts/",
  ".claude/",
  "*.tsbuildinfo",
];

/** Paths the production build cannot succeed without; a trailing slash means a directory. */
export const REQUIRED_PATHS = ["package.json", "next.config.ts", "src/app/layout.tsx", "content/posts/"];

const FORBIDDEN_NAMES = new Set(["nametoken.txt", "package-lock.json"]);
const FORBIDDEN_DIRS = new Set([".vercel", "plans", "packages", "__tests__", "scripts", ".claude"]);

const USAGE = "Usage: vercel-deploy.mjs --project <name> [--scope <team>] [--check]";

class UsageError extends Error {}

/**
 * Parses the CLI arguments.
 * @throws {UsageError} on an unknown flag, a missing value, or a missing `--project`.
 */
export function parseArgs(argv) {
  let check = false;
  let project;
  let scope;
  const valueOf = (flag, index) => {
    const value = argv[index];
    if (value === undefined || value.startsWith("--")) throw new UsageError(`${USAGE}\n${flag} requires a value`);
    return value;
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--check") check = true;
    else if (arg === "--project") project = valueOf(arg, ++i);
    else if (arg === "--scope") scope = valueOf(arg, ++i);
    else throw new UsageError(`${USAGE}\nUnknown argument: ${arg}`);
  }
  if (!project) throw new UsageError(`${USAGE}\n--project is required`);
  return { check, project, scope };
}

const isPathLike = (s) => !/\s/.test(s) && !s.includes("://") && (s.includes("/") || s.includes("."));
const normalize = (s) => s.replace(/^(\.?\/)+/, "");

function jsonStrings(value, out) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => jsonStrings(v, out));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      out.push(key);
      jsonStrings(v, out);
    }
  }
}

/** Extracts the unique path-like strings from a JSON or plain-text listing, in order of appearance. */
export function extractPaths(output) {
  let candidates = [];
  try {
    jsonStrings(JSON.parse(output), candidates);
  } catch {
    candidates = output
      .split(/\s+/)
      .filter((token) => !token.includes("://"))
      .map((token) => token.replace(/^[\s"'`,[\]{}()]+|[\s"'`,:[\]{}()]+$/g, ""));
  }
  return [...new Set(candidates.filter(isPathLike).map(normalize))];
}

function isForbidden(file) {
  const segments = file.split("/");
  const name = segments.at(-1);
  return (
    FORBIDDEN_NAMES.has(name) ||
    name.startsWith(".env") ||
    name.endsWith(".tsbuildinfo") ||
    segments.slice(0, -1).some((segment) => FORBIDDEN_DIRS.has(segment))
  );
}

/** Classifies a dry-run listing into forbidden paths and missing required paths. */
export function findUploadViolations(dryRunOutput) {
  const paths = extractPaths(dryRunOutput);
  const forbidden = paths.filter(isForbidden);
  const missing = REQUIRED_PATHS.filter((required) =>
    required.endsWith("/") ? !paths.some((p) => p.startsWith(required)) : !paths.includes(required),
  );
  return { forbidden, missing };
}

/** Default runner: no shell, so flag values never reach one. Resolves instead of rejecting. */
function defaultRun(command, args) {
  return new Promise((resolve) => {
    execFile(command, args, { maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === "number" ? error.code : 1) : 0;
      resolve({ code, stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

/**
 * Runs the check (and, without `--check`, the deploy).
 * @returns {Promise<number>} 0 on success, 1 on violations or a failed command, 2 on a usage error.
 */
export async function main(argv, deps = {}) {
  const run = deps.run ?? defaultRun;
  const log = deps.log ?? ((line) => console.log(line));

  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    log(error.message);
    return 2;
  }
  const { check, project, scope } = options;
  const scopeArgs = scope ? ["--scope", scope] : [];

  const dry = await run("vercel", ["deploy", "--dry", "--non-interactive", "--project", project, ...scopeArgs]);
  if (dry.code !== 0) {
    log(`Dry run failed with exit code ${dry.code}; refusing to deploy.`);
    return 1;
  }

  const listing = `${dry.stdout}\n${dry.stderr}`;
  const { forbidden, missing } = findUploadViolations(listing);
  const summary = `Upload check: ${extractPaths(listing).length} files, ${forbidden.length} forbidden, ${missing.length} missing`;
  if (forbidden.length > 0 || missing.length > 0) {
    forbidden.forEach((p) => log(`forbidden: ${p}`));
    missing.forEach((p) => log(`missing: ${p}`));
    log(summary);
    return 1;
  }
  if (check) {
    log(summary);
    return 0;
  }

  const prod = await run("vercel", ["deploy", "--prod", "--yes", "--project", project, ...scopeArgs]);
  if (prod.code !== 0) {
    log(`Production deploy failed with exit code ${prod.code}.`);
    log(summary);
    return 1;
  }
  const url = prod.stdout.match(/https:\/\/\S+/)?.[0];
  if (url) log(url);
  log(summary);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    },
  );
}
