// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { findLockfileViolations, findUploadViolations, main, parseArgs } from "../../scripts/vercel-deploy.mjs";

/** A listing that satisfies every required path and contains nothing forbidden. */
const CLEAN_FILES = ["package.json", "package-lock.json", "next.config.ts", "src/app/layout.tsx", "content/posts/hello.mdx", "public/icon.svg"];
const CLEAN_JSON = JSON.stringify({ files: CLEAN_FILES.map((file) => ({ file })) });

type Result = { code: number; stdout: string; stderr: string };

/** Recording stand-in for the `vercel` CLI: never spawns a process. */
function fakeRunner(results: Result[]) {
  const calls: { command: string; args: string[] }[] = [];
  const run = async (command: string, args: string[]) => {
    calls.push({ command, args });
    return results[calls.length - 1] ?? { code: 0, stdout: "", stderr: "" };
  };
  return { run, calls };
}

const ok = (stdout: string): Result => ({ code: 0, stdout, stderr: "" });

describe("findUploadViolations", () => {
  it("flags a secret file in a JSON listing", () => {
    const listing = JSON.stringify({ files: [...CLEAN_FILES, "nametoken.txt"] });

    expect(findUploadViolations(listing).forbidden).toEqual(["nametoken.txt"]);
  });

  it("flags a missing required build input", () => {
    const listing = JSON.stringify({ files: CLEAN_FILES.filter((f) => f !== "next.config.ts") });

    expect(findUploadViolations(listing).missing).toEqual(["next.config.ts"]);
  });

  it("reads the path field of each files entry", () => {
    const listing = JSON.stringify({ files: [{ path: "src/app/layout.tsx", size: 1, sha: "abc" }, { path: ".env.local", size: 2 }] });

    expect(findUploadViolations(listing).forbidden).toEqual([".env.local"]);
  });

  it("ignores forbidden names that only appear in the ignored array or other sections", () => {
    const listing = JSON.stringify({
      ignored: [".env.local", "nametoken.txt", "tsconfig.tsbuildinfo", ".claude"],
      largestFiles: [{ path: "plans/big.md" }],
      directories: [{ path: "scripts" }],
      files: CLEAN_FILES.map((path) => ({ path })),
    });

    expect(findUploadViolations(listing)).toEqual({ forbidden: [], missing: [] });
  });

  it("flags the same names when they appear in files", () => {
    const names = [".env.local", "nametoken.txt", "tsconfig.tsbuildinfo"];
    const listing = JSON.stringify({ ignored: names, files: [...CLEAN_FILES, ...names].map((path) => ({ path })) });

    expect(findUploadViolations(listing).forbidden).toEqual(names);
  });

  it.each([
    ["an empty listing", ""],
    ["plain text", "Uploading:\n  ./package.json\n  plans/secret-plan.md"],
    ["JSON without files", JSON.stringify({ ignored: [".env.local"], fileCount: 3 })],
    ["a non-array files value", JSON.stringify({ files: "package.json" })],
  ])("fails closed on %s", (_name, listing) => {
    expect(() => findUploadViolations(listing)).toThrow(/files/);
  });

  it("flags every forbidden pattern", () => {
    const forbidden = [
      ".env",
      ".env.production",
      "packages/rag-eval/main.py",
      "__tests__/a.test.ts",
      "scripts/vercel-deploy.mjs",
      ".claude/settings.json",
      "tsconfig.tsbuildinfo",
      "plans/x.md",
      ".vercel/project.json",
      "deep/nested/nametoken.txt",
    ];

    const result = findUploadViolations(JSON.stringify({ files: [...CLEAN_FILES, ...forbidden] }));

    expect(result.forbidden).toEqual(forbidden);
  });

  it.each([
    "nametoken.txt.bak",
    "public/nametoken.txt~",
    "NameToken.txt",
    ".ENV",
    "public/.Env",
    "Plans/x.md",
    "src/Scripts/a.mjs",
    "TSCONFIG.TSBUILDINFO",
  ])("flags the case or suffix variant %s", (variant) => {
    const listing = JSON.stringify({ files: [...CLEAN_FILES, variant] });

    expect(findUploadViolations(listing).forbidden).toEqual([variant]);
  });

  it("keeps legitimate files that merely resemble secrets", () => {
    const legit = [
      "public/images/photo.jpg",
      "src/app/layout.tsx",
      "content/posts/my-post.mdx",
      "package-lock.json",
      "package.json",
      "public/environment.svg",
    ];

    expect(findUploadViolations(JSON.stringify({ files: [...CLEAN_FILES, ...legit] })).forbidden).toEqual([]);
  });

  it("permits the lockfile in the listing", () => {
    const listing = JSON.stringify({ files: [...CLEAN_FILES, "package-lock.json"] });

    expect(findUploadViolations(listing).forbidden).toEqual([]);
  });

  it("passes a clean listing", () => {
    expect(findUploadViolations(CLEAN_JSON)).toEqual({ forbidden: [], missing: [] });
  });

  it("reports every required path as missing from an empty files array", () => {
    expect(findUploadViolations(JSON.stringify({ files: [] })).missing).toEqual([
      "package.json",
      "package-lock.json",
      "next.config.ts",
      "src/app/layout.tsx",
      "content/posts/",
    ]);
  });
});

describe("parseArgs", () => {
  it.each([
    [["--check", "--project", "my-ai-blog"], { check: true, project: "my-ai-blog", scope: undefined }],
    [["--project", "my-ai-blog"], { check: false, project: "my-ai-blog", scope: undefined }],
    [["--project", "my-ai-blog", "--scope", "team"], { check: false, project: "my-ai-blog", scope: "team" }],
  ])("accepts %j", (argv, expected) => {
    expect(parseArgs(argv)).toEqual(expected);
  });

  it.each([
    ["--project without a value", ["--project"]],
    ["--project followed by a flag", ["--project", "--check"]],
    ["--scope without a value", ["--project", "p", "--scope"]],
    ["an unknown flag", ["--project", "p", "--force"]],
    ["no --project", ["--check"]],
  ])("rejects %s with a usage error", (_name, argv) => {
    expect(() => parseArgs(argv)).toThrow(/usage/i);
  });
});

describe("findLockfileViolations", () => {
  const lock = (...urls: unknown[]) =>
    JSON.stringify({ packages: Object.fromEntries(urls.map((resolved, i) => [`node_modules/p${i}`, { version: "1.0.0", resolved }])) });

  it("accepts a lockfile that resolves only from the public registry", () => {
    expect(findLockfileViolations(lock("https://registry.npmjs.org/a/-/a-1.0.0.tgz"))).toEqual([]);
  });

  it("accepts entries without a resolved field", () => {
    expect(findLockfileViolations(JSON.stringify({ packages: { "": { name: "x" }, "node_modules/l": { link: true } } }))).toEqual([]);
  });

  it.each(["https://artifacts.apple.com/artifactory/api/npm/npm-apple/a/-/a-1.0.0.tgz", "https://npm.apple.com/a/-/a-1.0.0.tgz"])(
    "reports an internal host: %s",
    (url) => {
      const reasons = findLockfileViolations(lock("https://registry.npmjs.org/b/-/b-1.0.0.tgz", url));

      expect(reasons).toContain(`non-public registry host: ${new URL(url).hostname}`);
    },
  );

  it("reports any other non-public registry once", () => {
    const reasons = findLockfileViolations(lock("https://mirror.example.com/a.tgz", "https://mirror.example.com/b.tgz"));

    expect(reasons).toEqual(["non-public registry host: mirror.example.com"]);
  });

  it.each([
    ["git+ssh", "git+ssh://git@github.com/o/r.git#abc", "non-https resolved URL (git+ssh)"],
    ["git+https", "git+https://registry.npmjs.org/o/r.git", "non-https resolved URL (git+https)"],
    ["file", "file:../local-pkg", "non-https resolved URL (file)"],
    ["plain http", "http://registry.npmjs.org/a.tgz", "non-https resolved URL (http)"],
    ["uppercase scheme on another host", "HTTPS://Mirror.Example.com/a.tgz", "non-public registry host: mirror.example.com"],
    ["a non-default port", "https://registry.npmjs.org:8443/a.tgz", "non-public registry host: registry.npmjs.org"],
    ["a malformed URL", "not a url", "unparseable resolved URL"],
    ["a non-string value", 42, "non-string resolved value"],
  ])("rejects %s", (_name, resolved, reason) => {
    expect(findLockfileViolations(lock(resolved))).toEqual([reason]);
  });

  it("accepts an uppercase scheme and host that normalize to the public registry", () => {
    expect(findLockfileViolations(lock("HTTPS://Registry.NPMJS.org/a.tgz"))).toEqual([]);
  });

  it("finds nested resolved values in the legacy dependencies layout", () => {
    const legacy = JSON.stringify({ dependencies: { a: { dependencies: { b: { resolved: "https://mirror.example.com/b.tgz" } } } } });

    expect(findLockfileViolations(legacy)).toEqual(["non-public registry host: mirror.example.com"]);
  });

  it.each(["", "{not json", "null"])("treats unparseable or empty content %j as a violation", (text) => {
    expect(findLockfileViolations(text)).toEqual(["lockfile is not valid JSON"]);
  });

  it("never echoes credentials from a resolved URL", () => {
    const reasons = findLockfileViolations(
      lock("https://user:s3cret@registry.npmjs.org/a.tgz", "https://user:s3cret@mirror.example.com/b.tgz"),
    );

    expect(reasons.sort()).toEqual(["credentials in resolved URL", "non-public registry host: mirror.example.com"]);
    expect(JSON.stringify(reasons)).not.toContain("s3cret");
  });

  it("reports an apple.com mention outside resolved URLs", () => {
    expect(findLockfileViolations('{"note": "see https://npm.apple.com/x"}')).toEqual(["non-public registry host: npm.apple.com"]);
  });
});

describe("main", () => {
  const withLockfile = CLEAN_JSON;
  const publicLock = JSON.stringify({ packages: { "node_modules/a": { resolved: "https://registry.npmjs.org/a/-/a-1.0.0.tgz" } } });
  const appleLock = JSON.stringify({ packages: { "node_modules/a": { resolved: "https://npm.apple.com/a/-/a-1.0.0.tgz" } } });
  const readLockfile = async () => publicLock;

  it("a public-registry lockfile in the upload passes", async () => {
    const { run } = fakeRunner([ok(withLockfile)]);

    const code = await main(["--check", "--project", "p"], { run, log: vi.fn(), readLockfile });

    expect(code).toBe(0);
  });

  it("a lockfile with an internal registry host fails without a production deploy", async () => {
    const { run, calls } = fakeRunner([ok(withLockfile)]);
    const lines: string[] = [];

    const code = await main(["--project", "p"], { run, log: (l: string) => lines.push(l), readLockfile: async () => appleLock });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
    expect(lines).toContain("forbidden: package-lock.json (non-public registry host: npm.apple.com)");
  });

  it.each([
    ["a git+ssh dependency", JSON.stringify({ packages: { a: { resolved: "git+ssh://git@github.com/o/r.git" } } })],
    ["malformed JSON", "{oops"],
  ])("%s in the lockfile fails closed", async (_name, text) => {
    const { run, calls } = fakeRunner([ok(withLockfile)]);

    const code = await main(["--project", "p"], { run, log: vi.fn(), readLockfile: async () => text });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
  });

  it("a lockfile absent locally fails closed", async () => {
    const { run } = fakeRunner([ok(withLockfile)]);
    const lines: string[] = [];

    const code = await main(["--check", "--project", "p"], { run, log: (l: string) => lines.push(l), readLockfile: async () => null });

    expect(code).toBe(1);
    expect(lines).toContain("forbidden: package-lock.json (lockfile is missing locally)");
  });

  it("a lockfile missing from the upload listing fails as a missing required path", async () => {
    const listing = JSON.stringify({ files: CLEAN_FILES.filter((f) => f !== "package-lock.json") });
    const { run } = fakeRunner([ok(listing)]);
    const lines: string[] = [];

    const code = await main(["--check", "--project", "p"], { run, log: (l: string) => lines.push(l), readLockfile });

    expect(code).toBe(1);
    expect(lines).toContain("missing: package-lock.json");
  });

  it("credentials in a resolved URL never reach the log", async () => {
    const secretLock = JSON.stringify({ packages: { a: { resolved: "https://user:s3cret@mirror.example.com/a.tgz" } } });
    const { run } = fakeRunner([ok(withLockfile)]);
    const lines: string[] = [];

    const code = await main(["--project", "p"], { run, log: (l: string) => lines.push(l), readLockfile: async () => secretLock });

    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("mirror.example.com");
    expect(lines.join("\n")).not.toContain("s3cret");
  });

  it("--check never requests a production deploy", async () => {
    const { run, calls } = fakeRunner([ok(CLEAN_JSON)]);

    const code = await main(["--check", "--project", "my-ai-blog"], { run, log: vi.fn(), readLockfile });

    expect(code).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0].command).toBe("vercel");
    expect(calls[0].args).toEqual(["deploy", "--dry", "--non-interactive", "--project", "my-ai-blog"]);
    expect(calls[0].args).not.toContain("--prod");
  });

  it("passes --scope to the dry run when given", async () => {
    const { run, calls } = fakeRunner([ok(CLEAN_JSON)]);

    await main(["--check", "--project", "p", "--scope", "team"], { run, log: vi.fn(), readLockfile });

    expect(calls[0].args).toEqual(["deploy", "--dry", "--non-interactive", "--project", "p", "--scope", "team"]);
  });

  it("violations exit 1 without a production deploy", async () => {
    const listing = JSON.stringify({ files: [...CLEAN_FILES, "nametoken.txt"] });
    const { run, calls } = fakeRunner([ok(listing)]);
    const lines: string[] = [];

    const code = await main(["--project", "my-ai-blog"], { run, log: (l: string) => lines.push(l), readLockfile });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
    expect(calls.flatMap((c) => c.args)).not.toContain("--prod");
    expect(lines.join("\n")).toContain("nametoken.txt");
    expect(lines.at(-1)).toBe("Upload check: 7 files, 1 forbidden, 0 missing");
  });

  it("an ignored array with forbidden names does not block the deploy check", async () => {
    const listing = JSON.stringify({ ignored: [".env.local", "nametoken.txt"], files: CLEAN_FILES.map((path) => ({ path })) });
    const { run } = fakeRunner([ok(listing)]);

    const code = await main(["--check", "--project", "p"], { run, log: vi.fn(), readLockfile });

    expect(code).toBe(0);
  });

  it("a dry run without a files listing fails closed without a production deploy", async () => {
    const { run, calls } = fakeRunner([ok(JSON.stringify({ ignored: [] })), ok("https://x.vercel.app")]);
    const lines: string[] = [];

    const code = await main(["--project", "p"], { run, log: (l: string) => lines.push(l), readLockfile });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
    expect(lines.join("\n")).toMatch(/files/);
  });

  it("stderr noise never contributes paths", async () => {
    const { run } = fakeRunner([{ code: 0, stdout: CLEAN_JSON, stderr: "reading .env.local plans/x.md" }]);

    expect(await main(["--check", "--project", "p"], { run, log: vi.fn(), readLockfile })).toBe(0);
  });

  it("a failing dry run fails closed", async () => {
    const { run, calls } = fakeRunner([{ code: 1, stdout: CLEAN_JSON, stderr: "boom" }]);

    const code = await main(["--project", "my-ai-blog"], { run, log: vi.fn(), readLockfile });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
    expect(calls.flatMap((c) => c.args)).not.toContain("--prod");
  });

  it("a clean listing without --check requests exactly one production deploy with --project", async () => {
    const { run, calls } = fakeRunner([ok(CLEAN_JSON), ok("https://my-ai-blog-abc.vercel.app\n")]);
    const lines: string[] = [];

    const code = await main(["--project", "my-ai-blog"], { run, log: (l: string) => lines.push(l), readLockfile });

    expect(code).toBe(0);
    expect(calls).toHaveLength(2);
    expect(calls[1].args).toEqual(["deploy", "--prod", "--yes", "--project", "my-ai-blog"]);
    expect(calls.filter((c) => c.args.includes("--prod"))).toHaveLength(1);
    expect(lines).toContain("https://my-ai-blog-abc.vercel.app");
    expect(lines.at(-1)).toBe("Upload check: 6 files, 0 forbidden, 0 missing");
  });

  it("a failing production deploy returns 1", async () => {
    const { run } = fakeRunner([ok(CLEAN_JSON), { code: 1, stdout: "", stderr: "denied" }]);

    expect(await main(["--project", "p"], { run, log: vi.fn(), readLockfile })).toBe(1);
  });

  it("a usage error returns 2 without running vercel", async () => {
    const { run, calls } = fakeRunner([]);

    const code = await main(["--check"], { run, log: vi.fn() });

    expect(code).toBe(2);
    expect(calls).toHaveLength(0);
  });

  it("importing the module does not run vercel when it is not the entry point", async () => {
    const execFile = vi.fn();
    vi.doMock("node:child_process", () => ({ execFile }));
    const originalArgv = process.argv;
    process.argv = ["node", "/somewhere/else.mjs", "--project", "my-ai-blog", "--check"];

    try {
      vi.resetModules();
      await import("../../scripts/vercel-deploy.mjs");
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(execFile).not.toHaveBeenCalled();
    } finally {
      process.argv = originalArgv;
      vi.doUnmock("node:child_process");
      vi.resetModules();
    }
  });
});
