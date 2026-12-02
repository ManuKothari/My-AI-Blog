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
import { readFile } from "node:fs/promises";
import { runIfMain } from "./lib/run-cli.mjs";

/**
 * Names or directories that must never appear in the upload listing, written
 * in lowercase (paths are lowercased before matching). A trailing `/` matches
 * a directory at any depth, a leading or trailing `*` matches a file-name
 * suffix or prefix, anything else is an exact file name. Secret names are
 * prefixes so backups and editor leftovers (`nametoken.txt.bak`) match too.
 * `package-lock.json` is deliberately absent: it must ship, but only while it
 * resolves from the public registry (see `findLockfileViolations`).
 */
export const FORBIDDEN_PATTERNS = [
  "nametoken*",
  ".env*",
  ".vercel/",
  "plans/",
  "packages/",
  "__tests__/",
  "scripts/",
  ".claude/",
  "*.tsbuildinfo",
];

const LOCKFILE = "package-lock.json";

/**
 * Paths the production build cannot succeed without; a trailing slash means a
 * directory. The lockfile is required: it is committed, and an upload without
 * it would re-resolve dependencies unvetted.
 */
export const REQUIRED_PATHS = ["package.json", LOCKFILE, "next.config.ts", "src/app/layout.tsx", "content/posts/"];

const PUBLIC_REGISTRY_HOST = "registry.npmjs.org";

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

/**
 * Extracts the unique path-like strings from the `files` array of the dry-run
 * JSON, in order of appearance. Sibling sections (`ignored`, `directories`,
 * `largestFiles`) describe files that are excluded or merely summarized, so
 * they are never scanned.
 * @throws {Error} when the output is not JSON or has no `files` array: an upload that cannot be inspected must not ship.
 */
export function extractPaths(output) {
  let files;
  try {
    files = JSON.parse(output)?.files;
  } catch {
    files = undefined;
  }
  if (!Array.isArray(files)) throw new Error("dry-run output has no parseable files listing");
  const candidates = [];
  jsonStrings(files, candidates);
  return [...new Set(candidates.filter(isPathLike).map(normalize))];
}

/** Compiles one FORBIDDEN_PATTERNS entry into a predicate over `(directorySegments, fileName)`. */
function compilePattern(pattern) {
  if (pattern.endsWith("/")) {
    const dir = pattern.slice(0, -1);
    return (dirs) => dirs.includes(dir);
  }
  if (pattern.endsWith("*")) {
    const prefix = pattern.slice(0, -1);
    return (_dirs, name) => name.startsWith(prefix);
  }
  if (pattern.startsWith("*")) {
    const suffix = pattern.slice(1);
    return (_dirs, name) => name.endsWith(suffix);
  }
  return (_dirs, name) => name === pattern;
}

const FORBIDDEN_MATCHERS = FORBIDDEN_PATTERNS.map(compilePattern);

/** Matching is case-insensitive: patterns are lowercase and the path is lowercased first. */
function isForbidden(file) {
  const segments = file.toLowerCase().split("/");
  const name = segments.at(-1);
  const dirs = segments.slice(0, -1);
  return FORBIDDEN_MATCHERS.some((matches) => matches(dirs, name));
}

function collectResolved(value, out) {
  if (Array.isArray(value)) value.forEach((v) => collectResolved(v, out));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      if (key === "resolved") out.push(v);
      else collectResolved(v, out);
    }
  }
}

/** Reason a single `resolved` value may not ship, or null. Never echoes credentials or the raw value. */
function resolvedViolation(resolved) {
  if (typeof resolved !== "string") return "non-string resolved value";
  let url;
  try {
    url = new URL(resolved);
  } catch {
    return "unparseable resolved URL";
  }
  if (url.protocol !== "https:") return `non-https resolved URL (${url.protocol.replace(/:$/, "")})`;
  if (url.hostname !== PUBLIC_REGISTRY_HOST || url.port) return `non-public registry host: ${url.hostname}`;
  if (url.username || url.password) return "credentials in resolved URL";
  return null;
}

/**
 * Returns the distinct reasons a lockfile may not ship: it is not valid JSON,
 * any `resolved` value is not an `https:` URL on the public npm registry, or
 * an `apple.com` host is mentioned anywhere in the file. Reasons never contain
 * URL userinfo or paths, only scheme names and hostnames.
 */
export function findLockfileViolations(lockText) {
  const reasons = new Set();
  let lock;
  try {
    lock = JSON.parse(lockText);
  } catch {
    return ["lockfile is not valid JSON"];
  }
  if (!lock || typeof lock !== "object") return ["lockfile is not valid JSON"];
  const resolved = [];
  collectResolved(lock, resolved);
  for (const value of resolved) {
    const reason = resolvedViolation(value);
    if (reason) reasons.add(reason);
  }
  for (const match of lockText.matchAll(/[\w.-]*apple\.com/gi)) reasons.add(`non-public registry host: ${match[0].toLowerCase()}`);
  return [...reasons];
}

/** Reads the local lockfile; resolves to null when there is none. */
async function defaultReadLockfile() {
  try {
    return await readFile(LOCKFILE, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}

/**
 * Classifies a dry-run listing into forbidden paths and missing required paths.
 * @throws {Error} when the listing has no `files` array (see `extractPaths`).
 */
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
  const readLockfile = deps.readLockfile ?? defaultReadLockfile;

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

  let forbidden;
  let missing;
  let uploaded;
  try {
    ({ forbidden, missing } = findUploadViolations(dry.stdout));
    uploaded = extractPaths(dry.stdout);
  } catch (error) {
    log(`${error.message}; refusing to deploy.`);
    return 1;
  }
  let lockfileProblems = [];
  if (uploaded.includes(LOCKFILE)) {
    const lockText = await readLockfile();
    lockfileProblems = lockText === null ? ["lockfile is missing locally"] : findLockfileViolations(lockText);
  }
  const violationCount = forbidden.length + lockfileProblems.length;
  const summary = `Upload check: ${uploaded.length} files, ${violationCount} forbidden, ${missing.length} missing`;
  if (violationCount > 0 || missing.length > 0) {
    forbidden.forEach((p) => log(`forbidden: ${p}`));
    lockfileProblems.forEach((reason) => log(`forbidden: ${LOCKFILE} (${reason})`));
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

runIfMain(import.meta.url, main);
