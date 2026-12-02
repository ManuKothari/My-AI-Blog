// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runIfMain } from "../../scripts/lib/run-cli.mjs";

const SCRIPT = "/tmp/some-script.mjs";
const SCRIPT_URL = pathToFileURL(SCRIPT).href;

describe("runIfMain", () => {
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;

  beforeEach(() => {
    process.exitCode = undefined;
  });

  afterEach(() => {
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
    vi.restoreAllMocks();
  });

  it("does not call main when another file is the entry point", async () => {
    process.argv = ["node", "/tmp/other.mjs", "--x"];
    const main = vi.fn();

    expect(runIfMain(SCRIPT_URL, main)).toBeUndefined();
    expect(main).not.toHaveBeenCalled();
  });

  it("does not call main when there is no entry point", () => {
    process.argv = ["node"];
    const main = vi.fn();

    runIfMain(SCRIPT_URL, main);

    expect(main).not.toHaveBeenCalled();
  });

  it("passes the trailing arguments to main and stores its exit code", async () => {
    process.argv = ["node", SCRIPT, "--a", "b"];
    const main = vi.fn().mockResolvedValue(2);

    await runIfMain(SCRIPT_URL, main);

    expect(main).toHaveBeenCalledWith(["--a", "b"]);
    expect(process.exitCode).toBe(2);
  });

  it("runs main when the script is launched through a symlink", () => {
    const dir = mkdtempSync(join(tmpdir(), "run-cli-"));
    try {
      const real = join(dir, "real.mjs");
      const link = join(dir, "link.mjs");
      const helper = pathToFileURL(resolve("scripts/lib/run-cli.mjs")).href;
      writeFileSync(
        real,
        `import { runIfMain } from ${JSON.stringify(helper)};\n` +
          `runIfMain(import.meta.url, async () => { console.log("main ran"); return 3; });\n`,
      );
      symlinkSync(real, link);

      const result = spawnSync(process.execPath, [link], { encoding: "utf8" });

      expect(result.stdout).toContain("main ran");
      expect(result.status).toBe(3);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reports a rejection on stderr and exits 1", async () => {
    process.argv = ["node", SCRIPT];
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await runIfMain(SCRIPT_URL, () => Promise.reject(new Error("boom")));

    expect(error).toHaveBeenCalledWith("boom");
    expect(process.exitCode).toBe(1);
  });
});
