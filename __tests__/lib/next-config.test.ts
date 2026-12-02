// @vitest-environment node
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("next.config headers", () => {
  it("applies the four security headers to every path", async () => {
    const rules = await nextConfig.headers!();
    const rule = rules.find((r) => r.source === "/:path*");

    expect(rule).toBeDefined();
    expect(rule!.headers.map((h) => h.key).sort()).toEqual([
      "Permissions-Policy",
      "Referrer-Policy",
      "X-Content-Type-Options",
      "X-Frame-Options",
    ]);
  });
});

describe("next.config redirects", () => {
  it("permanently sends the www host to a fixed apex destination", async () => {
    const rules = await nextConfig.redirects!();
    const rule = rules.find((r) =>
      r.has?.some((h) => h.type === "host" && h.value === "www.manukothari.com"),
    );

    expect(rule).toBeDefined();
    expect(rule!.permanent).toBe(true);
    expect(rule!.destination).toBe("https://manukothari.com/:path*");
  });
});
