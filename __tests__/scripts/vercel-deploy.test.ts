// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { findLockfileHosts, findUploadViolations, main, parseArgs } from "../../scripts/vercel-deploy.mjs";

/** A listing that satisfies every required path and contains nothing forbidden. */
const CLEAN_FILES = ["package.json", "next.config.ts", "src/app/layout.tsx", "content/posts/hello.mdx", "public/icon.svg"];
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

  it("tolerates nested JSON and plain-text listings", () => {
    const nested = JSON.stringify({ a: { b: [{ path: "src/app/layout.tsx" }, { path: ".env.local" }] } });
    const text = ["Uploading:", "  ./package.json", "  plans/secret-plan.md", "  .vercel/project.json"].join("\n");

    expect(findUploadViolations(nested).forbidden).toEqual([".env.local"]);
    expect(findUploadViolations(text).forbidden).toEqual(["plans/secret-plan.md", ".vercel/project.json"]);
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

  it("fails an empty listing through the required paths", () => {
    expect(findUploadViolations("").missing).toEqual([
      "package.json",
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

describe("findLockfileHosts", () => {
  const lock = (...urls: string[]) =>
    JSON.stringify({ packages: Object.fromEntries(urls.map((resolved, i) => [`node_modules/p${i}`, { version: "1.0.0", resolved }])) });

  it("accepts a lockfile that resolves only from the public registry", () => {
    expect(findLockfileHosts(lock("https://registry.npmjs.org/a/-/a-1.0.0.tgz"))).toEqual([]);
  });

  it.each(["https://artifacts.apple.com/artifactory/api/npm/npm-apple/a/-/a-1.0.0.tgz", "https://npm.apple.com/a/-/a-1.0.0.tgz"])(
    "reports an internal host: %s",
    (url) => {
      expect(findLockfileHosts(lock("https://registry.npmjs.org/b/-/b-1.0.0.tgz", url))).toEqual([new URL(url).host]);
    },
  );

  it("reports any other non-public registry once", () => {
    const hosts = findLockfileHosts(lock("https://mirror.example.com/a.tgz", "https://mirror.example.com/b.tgz"));

    expect(hosts).toEqual(["mirror.example.com"]);
  });

  it("reports an apple.com mention outside resolved URLs", () => {
    expect(findLockfileHosts('{"note": "see https://npm.apple.com/x"}')).toEqual(["npm.apple.com"]);
  });
});

describe("main", () => {
  const withLockfile = JSON.stringify({ files: [...CLEAN_FILES, "package-lock.json"].map((file) => ({ file })) });
  const publicLock = JSON.stringify({ packages: { "node_modules/a": { resolved: "https://registry.npmjs.org/a/-/a-1.0.0.tgz" } } });
  const appleLock = JSON.stringify({ packages: { "node_modules/a": { resolved: "https://npm.apple.com/a/-/a-1.0.0.tgz" } } });

  it("a public-registry lockfile in the upload passes", async () => {
    const { run } = fakeRunner([ok(withLockfile)]);

    const code = await main(["--check", "--project", "p"], { run, log: vi.fn(), readLockfile: async () => publicLock });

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

  it("the lockfile is not read when it is not part of the upload", async () => {
    const { run } = fakeRunner([ok(CLEAN_JSON)]);
    const readLockfile = vi.fn();

    await main(["--check", "--project", "p"], { run, log: vi.fn(), readLockfile });

    expect(readLockfile).not.toHaveBeenCalled();
  });

  it("--check never requests a production deploy", async () => {
    const { run, calls } = fakeRunner([ok(CLEAN_JSON)]);

    const code = await main(["--check", "--project", "my-ai-blog"], { run, log: vi.fn() });

    expect(code).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0].command).toBe("vercel");
    expect(calls[0].args).toEqual(["deploy", "--dry", "--non-interactive", "--project", "my-ai-blog"]);
    expect(calls[0].args).not.toContain("--prod");
  });

  it("passes --scope to the dry run when given", async () => {
    const { run, calls } = fakeRunner([ok(CLEAN_JSON)]);

    await main(["--check", "--project", "p", "--scope", "team"], { run, log: vi.fn() });

    expect(calls[0].args).toEqual(["deploy", "--dry", "--non-interactive", "--project", "p", "--scope", "team"]);
  });

  it("violations exit 1 without a production deploy", async () => {
    const listing = JSON.stringify({ files: [...CLEAN_FILES, "nametoken.txt"] });
    const { run, calls } = fakeRunner([ok(listing)]);
    const lines: string[] = [];

    const code = await main(["--project", "my-ai-blog"], { run, log: (l: string) => lines.push(l) });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
    expect(calls.flatMap((c) => c.args)).not.toContain("--prod");
    expect(lines.join("\n")).toContain("nametoken.txt");
    expect(lines.at(-1)).toBe("Upload check: 6 files, 1 forbidden, 0 missing");
  });

  it("a failing dry run fails closed", async () => {
    const { run, calls } = fakeRunner([{ code: 1, stdout: CLEAN_JSON, stderr: "boom" }]);

    const code = await main(["--project", "my-ai-blog"], { run, log: vi.fn() });

    expect(code).toBe(1);
    expect(calls).toHaveLength(1);
    expect(calls.flatMap((c) => c.args)).not.toContain("--prod");
  });

  it("a clean listing without --check requests exactly one production deploy with --project", async () => {
    const { run, calls } = fakeRunner([ok(CLEAN_JSON), ok("https://my-ai-blog-abc.vercel.app\n")]);
    const lines: string[] = [];

    const code = await main(["--project", "my-ai-blog"], { run, log: (l: string) => lines.push(l) });

    expect(code).toBe(0);
    expect(calls).toHaveLength(2);
    expect(calls[1].args).toEqual(["deploy", "--prod", "--yes", "--project", "my-ai-blog"]);
    expect(calls.filter((c) => c.args.includes("--prod"))).toHaveLength(1);
    expect(lines).toContain("https://my-ai-blog-abc.vercel.app");
    expect(lines.at(-1)).toBe("Upload check: 5 files, 0 forbidden, 0 missing");
  });

  it("a failing production deploy returns 1", async () => {
    const { run } = fakeRunner([ok(CLEAN_JSON), { code: 1, stdout: "", stderr: "denied" }]);

    expect(await main(["--project", "p"], { run, log: vi.fn() })).toBe(1);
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
