#!/usr/bin/env node
/**
 * Image-metadata scan: fails when a JPEG, PNG, or WebP under the shipped
 * directories carries EXIF or XMP GPS data. The parser is dependency-free and
 * fails closed: anything it cannot read counts as a finding. Output names
 * paths and reasons only, never metadata values.
 */
import { promises as fsPromises } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Directories that the deployment allowlist re-includes. */
export const SCAN_ROOTS = ["public", "src", "content"];
export const PARSED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
export const FAIL_CLOSED_EXTENSIONS = [".heic", ".heif", ".avif", ".tif", ".tiff"];

const GPS_IFD_POINTER_TAG = 0x8825;
const XMP_GPS_RE = /GPSLatitude|GPSLongitude/;
const JPEG_XMP_PREFIXES = ["http://ns.adobe.com/xap/1.0/\0", "http://ns.adobe.com/xmp/extension/\0"];

class ParseError extends Error {}

const CHUNK = 8192;

/** Decodes a byte range byte-for-byte (Latin-1) in slices, so large blocks never exceed the argument-count limit. */
const ascii = (bytes, start, end) => {
  if (start < 0 || end > bytes.length || start > end) throw new ParseError("out of bounds");
  let out = "";
  for (let i = start; i < end; i += CHUNK) {
    out += String.fromCharCode(...bytes.subarray(i, Math.min(i + CHUNK, end)));
  }
  return out;
};

function view(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** Bounds-checked unsigned reads shared by every container reader. */
function read(bytes, offset, size, littleEndian = false) {
  if (offset < 0 || offset + size > bytes.length) throw new ParseError("out of bounds");
  const v = view(bytes);
  if (size === 1) return v.getUint8(offset);
  return size === 2 ? v.getUint16(offset, littleEndian) : v.getUint32(offset, littleEndian);
}

/** Looks for the GPS IFD pointer among the entries of IFD0 in a TIFF block. */
function tiffHasGps(tiff) {
  const order = ascii(tiff, 0, 2);
  if (order !== "II" && order !== "MM") throw new ParseError("bad byte order");
  const le = order === "II";
  if (read(tiff, 2, 2, le) !== 42) throw new ParseError("bad TIFF magic");
  const ifd = read(tiff, 4, 4, le);
  const count = read(tiff, ifd, 2, le);
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    read(tiff, entry + 8, 4, le); // the whole entry must lie inside the block
    if (read(tiff, entry, 2, le) === GPS_IFD_POINTER_TAG) return true;
  }
  return false;
}

const hasXmpGps = (bytes) => XMP_GPS_RE.test(ascii(bytes, 0, bytes.length));

/** Yields `{ kind: "exif" | "xmp", data }` blocks from a JPEG's APP1 segments. */
function* jpegSegments(bytes) {
  let pos = 2;
  while (pos < bytes.length) {
    if (read(bytes, pos, 1) !== 0xff) throw new ParseError("expected marker");
    const marker = read(bytes, pos + 1, 1);
    if (marker === 0xff) {
      pos += 1;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2;
      continue;
    }
    const length = read(bytes, pos + 2, 2);
    const start = pos + 4;
    const end = pos + 2 + length;
    if (length < 2 || end > bytes.length) throw new ParseError("segment overruns file");
    if (marker === 0xe1) {
      const data = bytes.subarray(start, end);
      if (ascii(data, 0, Math.min(6, data.length)) === "Exif\0\0") {
        yield { kind: "exif", data: data.subarray(6) };
      } else {
        const prefix = JPEG_XMP_PREFIXES.find((p) => data.length >= p.length && ascii(data, 0, p.length) === p);
        if (prefix) yield { kind: "xmp", data: data.subarray(prefix.length) };
      }
    }
    pos = end;
  }
}

const XMP_PNG_KEYWORD = "XML:com.adobe.xmp";
const PNG_TEXT_TYPES = ["tEXt", "zTXt", "iTXt"];

/**
 * Yields EXIF and XMP blocks from PNG `eXIf` chunks and text chunks. Text
 * chunks that may hide metadata but cannot be read here (any zTXt or
 * compressed iTXt, any "Raw profile type" ImageMagick/exiftool dump) fail
 * closed by throwing.
 */
function* pngChunks(bytes) {
  let pos = 8;
  while (pos < bytes.length) {
    const length = read(bytes, pos, 4);
    const type = ascii(bytes, pos + 4, pos + 8);
    const start = pos + 8;
    const end = start + length;
    if (end + 4 > bytes.length) throw new ParseError("chunk overruns file");
    const data = bytes.subarray(start, end);
    if (type === "eXIf") yield { kind: "exif", data };
    if (PNG_TEXT_TYPES.includes(type)) {
      const nul = data.indexOf(0);
      const keywordEnd = nul >= 0 ? nul : data.length;
      const keyword = ascii(data, 0, keywordEnd);
      if (type === "zTXt") throw new ParseError("compressed text chunk");
      if (type === "iTXt" && read(data, keywordEnd + 1, 1) !== 0) throw new ParseError("compressed text chunk");
      if (keyword.startsWith("Raw profile type")) throw new ParseError("raw metadata profile");
      if (keyword === XMP_PNG_KEYWORD) {
        yield { kind: "xmp", data: data.subarray(type === "iTXt" ? keywordEnd + 3 : keywordEnd + 1) };
      }
    }
    if (type === "IEND") return;
    pos = end + 4;
  }
}

/** Yields EXIF and XMP blocks from a WebP RIFF container. */
function* riffChunks(bytes) {
  let pos = 12;
  while (pos < bytes.length) {
    const type = ascii(bytes, pos, pos + 4);
    const length = read(bytes, pos + 4, 4, true);
    const start = pos + 8;
    const end = start + length;
    if (end > bytes.length) throw new ParseError("chunk overruns file");
    const data = bytes.subarray(start, end);
    if (type === "EXIF") {
      const hasPrefix = data.length >= 6 && ascii(data, 0, 6) === "Exif\0\0";
      yield { kind: "exif", data: hasPrefix ? data.subarray(6) : data };
    }
    if (type === "XMP ") yield { kind: "xmp", data };
    pos = end + (length % 2);
  }
}

function blocksFor(bytes) {
  if (read(bytes, 0, 2) === 0xffd8) return jpegSegments(bytes);
  if (ascii(bytes, 0, 4) === "\x89PNG") return pngChunks(bytes);
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return riffChunks(bytes);
  throw new ParseError("content does not match the extension");
}

/**
 * Returns a reason when the image carries (or may hide) location metadata,
 * otherwise null. Unknown extensions are not images and return null.
 */
export function detectImageGps(bytes, fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (FAIL_CLOSED_EXTENSIONS.includes(ext)) return "unsupported-format";
  if (!PARSED_EXTENSIONS.includes(ext)) return null;

  let found = null;
  try {
    for (const { kind, data } of blocksFor(bytes)) {
      if (kind === "exif" && tiffHasGps(data)) return "exif-gps";
      if (kind === "xmp" && hasXmpGps(data)) found = "xmp-gps";
    }
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    return found ?? "unparseable";
  }
  return found;
}

async function* walk(fsImpl, dir) {
  const entries = await fsImpl.readdir(dir, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") yield* walk(fsImpl, full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

function displayPath(file) {
  const relative = path.relative(process.cwd(), file);
  return relative.startsWith("..") ? file : relative.split(path.sep).join("/");
}

export async function scanImages(roots, fsImpl = fsPromises) {
  const findings = [];
  let scanned = 0;
  for (const root of roots) {
    try {
      for await (const file of walk(fsImpl, path.resolve(root))) {
        const ext = path.extname(file).toLowerCase();
        const scannable = PARSED_EXTENSIONS.includes(ext) || FAIL_CLOSED_EXTENSIONS.includes(ext);
        if (!scannable) continue;
        scanned += 1;
        try {
          const bytes = PARSED_EXTENSIONS.includes(ext) ? new Uint8Array(await fsImpl.readFile(file)) : new Uint8Array(0);
          const reason = detectImageGps(bytes, file);
          if (reason) findings.push({ path: displayPath(file), reason });
        } catch (error) {
          throw new Error(`${displayPath(file)}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
        }
      }
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  return { scanned, findings };
}

export async function main(argv, deps = {}) {
  const log = deps.log ?? ((line) => console.log(line));
  const roots = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--root") roots.push(argv[++i]);
  }
  const { scanned, findings } = await scanImages(roots.length > 0 ? roots : SCAN_ROOTS, deps.fsImpl);
  for (const f of findings) log(`${f.path}  ${f.reason}`);
  log(`Scanned ${scanned} images: ${findings.length} with location metadata`);
  return findings.length > 0 ? 1 : 0;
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
