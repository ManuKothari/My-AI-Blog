// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { detectImageGps, main, scanImages } from "../../scripts/scan-image-metadata.mjs";

const enc = new TextEncoder();
const cat = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap((p) => [...p]));
const u16 = (n: number, le: boolean) => (le ? [n & 255, n >> 8] : [n >> 8, n & 255]);
const u32 = (n: number, le: boolean) => {
  const b = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  return le ? b.reverse() : b;
};

/** Minimal TIFF: one IFD0 entry, optionally the GPS IFD pointer (0x8825). */
function tiff(order: "II" | "MM", opts: { gps: boolean; truncated?: boolean }): Uint8Array {
  const le = order === "II";
  const tag = opts.gps ? 0x8825 : 0x010f;
  const entry = [...u16(tag, le), ...u16(4, le), ...u32(1, le), ...u32(26, le)];
  const bytes = [...enc.encode(order), ...u16(42, le), ...u32(8, le), ...u16(1, le), ...entry, ...u32(0, le)];
  return Uint8Array.from(opts.truncated ? bytes.slice(0, 16) : bytes);
}

function jpeg(...segments: { marker: number; data: Uint8Array }[]): Uint8Array {
  const parts = segments.map(({ marker, data }) => Uint8Array.from([0xff, marker, ...u16(data.length + 2, false), ...data]));
  return cat(Uint8Array.from([0xff, 0xd8]), ...parts, Uint8Array.from([0xff, 0xda, 0, 2, 0xff, 0xd9]));
}
const app1 = (data: Uint8Array) => ({ marker: 0xe1, data });
const exifApp1 = (t: Uint8Array) => app1(cat(enc.encode("Exif\0\0"), t));
const xmpApp1 = (xml: string) => app1(cat(enc.encode("http://ns.adobe.com/xap/1.0/\0"), enc.encode(xml)));

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  return cat(Uint8Array.from(u32(data.length, false)), enc.encode(type), data, Uint8Array.from([0, 0, 0, 0]));
}
/** A PNG text chunk: `keyword NUL rest`. */
const textChunk = (type: string, keyword: string, rest: string) => pngChunk(type, enc.encode(`${keyword}\0${rest}`));
const png = (...chunks: Uint8Array[]) =>
  cat(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk("IHDR", new Uint8Array(13)), ...chunks, pngChunk("IEND", new Uint8Array(0)));

function webp(...chunks: { type: string; data: Uint8Array }[]): Uint8Array {
  const body = chunks.map(({ type, data }) =>
    cat(enc.encode(type), Uint8Array.from(u32(data.length, true)), data, Uint8Array.from(data.length % 2 ? [0] : [])),
  );
  const payload = cat(enc.encode("WEBP"), ...body);
  return cat(enc.encode("RIFF"), Uint8Array.from(u32(payload.length, true)), payload);
}

const XMP_GPS = '<x:xmpmeta><rdf:Description exif:GPSLatitude="1,2.3N"/></x:xmpmeta>';
const XMP_CLEAN = '<x:xmpmeta><rdf:Description xmp:CreatorTool="x"/></x:xmpmeta>';

const CASES: [string, Uint8Array, string, string | null][] = [
  ["JPEG EXIF GPS, little-endian", jpeg(exifApp1(tiff("II", { gps: true }))), "a.jpg", "exif-gps"],
  ["JPEG EXIF GPS, big-endian", jpeg(exifApp1(tiff("MM", { gps: true }))), "a.jpg", "exif-gps"],
  ["JPEG EXIF without GPS", jpeg(exifApp1(tiff("MM", { gps: false }))), "a.jpeg", null],
  ["JPEG without APP1", jpeg({ marker: 0xe0, data: enc.encode("JFIF\0") }), "a.jpg", null],
  ["JPEG XMP with GPSLatitude", jpeg(xmpApp1(XMP_GPS)), "a.jpg", "xmp-gps"],
  ["JPEG XMP without GPS", jpeg(xmpApp1(XMP_CLEAN)), "a.jpg", null],
  ["PNG eXIf with GPS", png(pngChunk("eXIf", tiff("MM", { gps: true }))), "a.png", "exif-gps"],
  ["PNG without metadata", png(), "a.png", null],
  [
    "PNG iTXt XMP with GPSLongitude",
    png(pngChunk("iTXt", cat(enc.encode("XML:com.adobe.xmp\0"), Uint8Array.from([0, 0]), enc.encode("\0\0<a GPSLongitude='1'/>")))),
    "a.png",
    "xmp-gps",
  ],
  [
    "PNG compressed iTXt XMP",
    png(pngChunk("iTXt", cat(enc.encode("XML:com.adobe.xmp\0"), Uint8Array.from([1, 0]), enc.encode("\0\0xxxx")))),
    "a.png",
    "unparseable",
  ],
  ["PNG tEXt Raw profile type exif", png(textChunk("tEXt", "Raw profile type exif", "\n4578")), "a.png", "unparseable"],
  ["PNG tEXt Raw profile type APP1", png(textChunk("tEXt", "Raw profile type APP1", "\n4578")), "a.png", "unparseable"],
  ["PNG zTXt is compressed", png(textChunk("zTXt", "Raw profile type xmp", "\0xxxx")), "a.png", "unparseable"],
  ["PNG zTXt of any keyword", png(textChunk("zTXt", "Comment", "\0xxxx")), "a.png", "unparseable"],
  ["PNG tEXt XMP with GPS", png(textChunk("tEXt", "XML:com.adobe.xmp", XMP_GPS)), "a.png", "xmp-gps"],
  ["PNG tEXt XMP without GPS", png(textChunk("tEXt", "XML:com.adobe.xmp", XMP_CLEAN)), "a.png", null],
  ["PNG tEXt ordinary comment", png(textChunk("tEXt", "Comment", "hello")), "a.png", null],
  ["PNG iTXt Raw profile type", png(textChunk("iTXt", "Raw profile type exif", "\0\0\0\0xx")), "a.png", "unparseable"],
  ["WebP XMP block larger than 125 KB", webp({ type: "XMP ", data: enc.encode(`<x ${"a".repeat(130_000)} GPSLatitude="1"/>`) }), "a.webp", "xmp-gps"],
  ["PNG tEXt XMP block larger than 125 KB", png(textChunk("tEXt", "XML:com.adobe.xmp", `${"a".repeat(130_000)} GPSLatitude`)), "a.png", "xmp-gps"],
  ["WebP EXIF with GPS", webp({ type: "EXIF", data: tiff("II", { gps: true }) }), "a.webp", "exif-gps"],
  ["WebP XMP with GPS", webp({ type: "XMP ", data: enc.encode(XMP_GPS) }), "a.webp", "xmp-gps"],
  ["truncated EXIF", jpeg(exifApp1(tiff("MM", { gps: true, truncated: true }))), "a.jpg", "unparseable"],
  ["truncated JPEG segment", jpeg(exifApp1(tiff("MM", { gps: true }))).slice(0, 12), "a.jpg", "unparseable"],
  ["content that is not the declared format", enc.encode("not an image"), "a.png", "unparseable"],
  ["HEIC is never parsed", new Uint8Array(4), "photo.heic", "unsupported-format"],
  ["SVG is not scanned", enc.encode("<svg/>"), "logo.svg", null],
];

describe("detectImageGps", () => {
  it.each(CASES)("%s", (_name, bytes, fileName, expected) => {
    expect(detectImageGps(bytes, fileName)).toBe(expected);
  });
});

describe("scanImages and main", () => {
  let tmp: string | undefined;

  afterEach(async () => {
    if (tmp) await rm(tmp, { recursive: true, force: true });
    tmp = undefined;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  async function makeTree(clean: boolean): Promise<string> {
    tmp = await mkdtemp(path.join(tmpdir(), "scan-images-"));
    await mkdir(path.join(tmp, "nested", "deep"), { recursive: true });
    await writeFile(path.join(tmp, "nested", "deep", "ok.png"), png());
    await writeFile(path.join(tmp, "logo.svg"), "<svg/>");
    await writeFile(path.join(tmp, "notes.txt"), "text");
    if (!clean) {
      await writeFile(path.join(tmp, "nested", "photo.jpg"), jpeg(exifApp1(tiff("MM", { gps: true }))));
    }
    return tmp;
  }

  it("scanImages reports nested findings with relative paths and skips unscanned types", async () => {
    const root = await makeTree(false);

    const result = await scanImages([root, path.join(root, "missing")]);

    expect(result.scanned).toBe(2);
    expect(result.findings).toEqual([{ path: path.join(root, "nested", "photo.jpg"), reason: "exif-gps" }]);
  });

  it("main returns 1 and prints only paths and reasons", async () => {
    const root = await makeTree(false);
    const lines: string[] = [];

    const code = await main(["--root", root], { log: (l: string) => lines.push(l) });

    expect(code).toBe(1);
    expect(lines).toEqual([
      `${path.join(root, "nested", "photo.jpg")}  exif-gps`,
      "Scanned 2 images: 1 with location metadata",
    ]);
  });

  it("main returns 0 with the summary for a clean tree", async () => {
    const root = await makeTree(true);
    const lines: string[] = [];

    const code = await main(["--root", root], { log: (l: string) => lines.push(l) });

    expect(code).toBe(0);
    expect(lines).toEqual(["Scanned 1 images: 0 with location metadata"]);
  });

  it("a read failure names the offending file", async () => {
    const root = await makeTree(true);
    const fsImpl = {
      readdir: (await import("node:fs/promises")).readdir,
      readFile: async () => {
        throw Object.assign(new Error("permission denied"), { code: "EACCES" });
      },
    };

    await expect(scanImages([root], fsImpl as never)).rejects.toThrow(/ok\.png.*permission denied/);
  });

  it("importing the module runs nothing", async () => {
    const fetchStub = vi.fn();
    vi.stubGlobal("fetch", fetchStub);
    const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    const spawn = vi.fn();
    const writeFileSync = vi.fn();
    const writeFileAsync = vi.fn();
    vi.doMock("node:child_process", () => ({ spawn, spawnSync: spawn, exec: spawn, execFile: spawn }));
    vi.doMock("node:fs", async (importOriginal) => ({
      ...(await importOriginal<typeof import("node:fs")>()),
      writeFileSync,
    }));
    vi.doMock("node:fs/promises", async (importOriginal) => ({
      ...(await importOriginal<typeof import("node:fs/promises")>()),
      writeFile: writeFileAsync,
    }));

    await import("../../scripts/scan-image-metadata.mjs");

    expect(fetchStub).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
    expect(spawn).not.toHaveBeenCalled();
    expect(writeFileSync).not.toHaveBeenCalled();
    expect(writeFileAsync).not.toHaveBeenCalled();
  });
});
