/**
 * A small, dependency-free QR Code generator (ISO/IEC 18004).
 *
 * The platform shows a scannable code for every published cryptocurrency
 * receiving address. Rendering it here — rather than asking an administrator
 * to upload a picture, or calling a third-party image service with a wallet
 * address — keeps the deposit flow self-contained: no external request ever
 * sees the address, and the code can never drift out of step with the address
 * it is supposed to encode.
 *
 * Byte mode, error correction level M, versions 1 to 10 (up to 213 bytes,
 * comfortably longer than any wallet address).
 */

/* -------------------------------------------------------------------------- */
/* Tables                                                                      */
/* -------------------------------------------------------------------------- */

type Ecc = "L" | "M" | "Q" | "H";

const ECC_FORMAT_BITS: Record<Ecc, number> = { L: 1, M: 0, Q: 3, H: 2 };

/** Error correction codewords per block, indexed by version. */
const ECC_CODEWORDS_PER_BLOCK: Record<Ecc, number[]> = {
  // prettier-ignore
  L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  // prettier-ignore
  M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  // prettier-ignore
  Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  // prettier-ignore
  H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
};

/** Number of error correction blocks, indexed by version. */
const NUM_BLOCKS: Record<Ecc, number[]> = {
  // prettier-ignore
  L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  // prettier-ignore
  M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  // prettier-ignore
  Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  // prettier-ignore
  H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
};

/** Minimum version. */
const MIN_VERSION = 1;
/** Maximum version this generator supports. */
const MAX_VERSION = 10;

/* -------------------------------------------------------------------------- */
/* Capacity                                                                    */
/* -------------------------------------------------------------------------- */

function rawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function totalCodewords(version: number): number {
  return Math.floor(rawDataModules(version) / 8);
}

function dataCodewords(version: number, ecl: Ecc): number {
  return (
    totalCodewords(version) -
    ECC_CODEWORDS_PER_BLOCK[ecl][version] * NUM_BLOCKS[ecl][version]
  );
}

function characterCountBits(version: number): number {
  if (version <= 9) return 8;
  if (version <= 26) return 16;
  return 16;
}

function alignmentPatternPositions(version: number): number[] {
  if (version === 1) return [];
  const numAlign = Math.floor(version / 7) + 2;
  const size = version * 4 + 17;
  const step =
    version === 32
      ? 26
      : Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result: number[] = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/* Galois field arithmetic for Reed-Solomon                                    */
/* -------------------------------------------------------------------------- */

function gfMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

/** Generator polynomial coefficients for `degree` error correction codewords. */
function reedSolomonDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMultiply(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMultiply(root, 0x02);
  }
  return result;
}

function reedSolomonRemainder(data: number[], divisor: number[]): number[] {
  const result = divisor.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ (result.shift() as number);
    result.push(0);
    for (let i = 0; i < result.length; i++) {
      result[i] ^= gfMultiply(divisor[i], factor);
    }
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/* Bit buffer                                                                  */
/* -------------------------------------------------------------------------- */

class BitBuffer {
  readonly bits: number[] = [];

  append(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--) {
      this.bits.push((value >>> i) & 1);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Encoder                                                                     */
/* -------------------------------------------------------------------------- */

export interface QrCode {
  version: number;
  size: number;
  /** `modules[y][x]` — true means a dark module. */
  modules: boolean[][];
}

function utf8Bytes(text: string): number[] {
  const out: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) as number;
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      out.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return out;
}

function chooseVersion(byteLength: number, ecl: Ecc): number {
  for (let version = MIN_VERSION; version <= MAX_VERSION; version++) {
    const capacityBits = dataCodewords(version, ecl) * 8;
    const needed =
      4 + characterCountBits(version) + byteLength * 8;
    if (needed <= capacityBits) return version;
  }
  throw new Error(
    `The value is too long for a QR code (${byteLength} bytes, maximum ${
      dataCodewords(MAX_VERSION, ecl) - 3
    } bytes).`,
  );
}

function buildCodewords(data: number[], version: number, ecl: Ecc): number[] {
  const buffer = new BitBuffer();
  buffer.append(0b0100, 4); // byte mode
  buffer.append(data.length, characterCountBits(version));
  for (const byte of data) buffer.append(byte, 8);

  const capacityBits = dataCodewords(version, ecl) * 8;
  buffer.append(0, Math.min(4, capacityBits - buffer.bits.length));
  while (buffer.bits.length % 8 !== 0) buffer.bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < buffer.bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | buffer.bits[i + j];
    codewords.push(byte);
  }
  for (let pad = 0xec; codewords.length < dataCodewords(version, ecl); pad ^= 0xec ^ 0x11) {
    codewords.push(pad);
  }

  // Split into blocks, compute error correction, interleave.
  const numBlocks = NUM_BLOCKS[ecl][version];
  const eccLength = ECC_CODEWORDS_PER_BLOCK[ecl][version];
  const rawCodewords = totalCodewords(version);
  const shortBlockLength = Math.floor(rawCodewords / numBlocks) - eccLength;
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);

  const blocks: { data: number[]; ecc: number[] }[] = [];
  const divisor = reedSolomonDivisor(eccLength);
  let offset = 0;
  for (let i = 0; i < numBlocks; i++) {
    const length = shortBlockLength + (i < numShortBlocks ? 0 : 1);
    const blockData = codewords.slice(offset, offset + length);
    offset += length;
    blocks.push({ data: blockData, ecc: reedSolomonRemainder(blockData, divisor) });
  }

  const result: number[] = [];
  for (let i = 0; i < shortBlockLength + 1; i++) {
    for (let b = 0; b < numBlocks; b++) {
      // The short blocks have no codeword at the last data index.
      if (i < blocks[b].data.length) result.push(blocks[b].data[i]);
    }
  }
  for (let i = 0; i < eccLength; i++) {
    for (let b = 0; b < numBlocks; b++) result.push(blocks[b].ecc[i]);
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/* Matrix                                                                      */
/* -------------------------------------------------------------------------- */

class Matrix {
  readonly size: number;
  readonly modules: boolean[][] = [];
  readonly isFunction: boolean[][] = [];

  constructor(size: number) {
    this.size = size;
    for (let y = 0; y < size; y++) {
      this.modules.push(new Array<boolean>(size).fill(false));
      this.isFunction.push(new Array<boolean>(size).fill(false));
    }
  }

  set(x: number, y: number, dark: boolean, isFunction: boolean): void {
    this.modules[y][x] = dark;
    this.isFunction[y][x] = isFunction;
  }

  get(x: number, y: number): boolean {
    return this.modules[y][x];
  }
}

function drawFunctionPatterns(matrix: Matrix, version: number): void {
  const size = matrix.size;

  // Timing patterns.
  for (let i = 0; i < size; i++) {
    matrix.set(6, i, i % 2 === 0, true);
    matrix.set(i, 6, i % 2 === 0, true);
  }

  // Finder patterns with separators.
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        matrix.set(x, y, dist !== 2 && dist !== 4, true);
      }
    }
  }

  // Alignment patterns.
  const positions = alignmentPatternPositions(version);
  for (const cy of positions) {
    for (const cx of positions) {
      const isFinderCorner =
        (cx === 6 && cy === 6) ||
        (cx === 6 && cy === size - 7) ||
        (cx === size - 7 && cy === 6);
      if (isFinderCorner) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          matrix.set(cx + dx, cy + dy, dist !== 1, true);
        }
      }
    }
  }

  // Dark module.
  matrix.set(8, size - 8, true, true);

  // Reserve the format information areas.
  // Index 6 is skipped on both axes: those two modules belong to the timing
  // patterns, not to the format information, and clearing them would break
  // the timing pattern that a scanner uses to read the code.
  for (let i = 0; i < 9; i++) {
    if (i === 6) continue;
    matrix.set(i, 8, false, true);
    matrix.set(8, i, false, true);
  }
  for (let i = 0; i < 8; i++) {
    matrix.set(size - 1 - i, 8, false, true);
    matrix.set(8, size - 1 - i, false, true);
  }

  // Version information (version 7 and above).
  if (version >= 7) {
    let remainder = version;
    for (let i = 0; i < 12; i++) {
      remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
    }
    const bits = (version << 12) | remainder;
    for (let i = 0; i < 18; i++) {
      const bit = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      matrix.set(a, b, bit, true);
      matrix.set(b, a, bit, true);
    }
  }
}

function drawCodewords(matrix: Matrix, codewords: number[]): void {
  const size = matrix.size;
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (matrix.isFunction[y][x]) continue;
        let dark = false;
        if (bitIndex < codewords.length * 8) {
          dark = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1;
        }
        matrix.set(x, y, dark, false);
        bitIndex++;
      }
    }
  }
}

const MASK_FUNCTIONS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x, y) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function applyMask(matrix: Matrix, mask: number): void {
  const fn = MASK_FUNCTIONS[mask];
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (matrix.isFunction[y][x]) continue;
      if (fn(x, y)) matrix.modules[y][x] = !matrix.modules[y][x];
    }
  }
}

function formatInfoBits(ecl: Ecc, mask: number): number {
  const data = (ECC_FORMAT_BITS[ecl] << 3) | mask;
  let remainder = data;
  for (let i = 0; i < 10; i++) {
    remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
  }
  return ((data << 10) | remainder) ^ 0x5412;
}

function drawFormatInfo(matrix: Matrix, ecl: Ecc, mask: number): void {
  const size = matrix.size;
  const bits = formatInfoBits(ecl, mask);

  // First copy, around the top-left finder.
  for (let i = 0; i <= 5; i++) matrix.set(8, i, ((bits >>> i) & 1) === 1, true);
  matrix.set(8, 7, ((bits >>> 6) & 1) === 1, true);
  matrix.set(8, 8, ((bits >>> 7) & 1) === 1, true);
  matrix.set(7, 8, ((bits >>> 8) & 1) === 1, true);
  for (let i = 9; i < 15; i++) matrix.set(14 - i, 8, ((bits >>> i) & 1) === 1, true);

  // Second copy, split between the other two finders.
  for (let i = 0; i < 8; i++) matrix.set(size - 1 - i, 8, ((bits >>> i) & 1) === 1, true);
  for (let i = 8; i < 15; i++) matrix.set(8, size - 15 + i, ((bits >>> i) & 1) === 1, true);
  matrix.set(8, size - 8, true, true);
}

/** Penalty score used to choose the least visually confusing mask. */
function penaltyScore(matrix: Matrix): number {
  const size = matrix.size;
  let score = 0;

  // Rule 1 — runs of five or more identical modules.
  for (let y = 0; y < size; y++) {
    let run = 1;
    for (let x = 1; x < size; x++) {
      if (matrix.get(x, y) === matrix.get(x - 1, y)) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let x = 0; x < size; x++) {
    let run = 1;
    for (let y = 1; y < size; y++) {
      if (matrix.get(x, y) === matrix.get(x, y - 1)) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }

  // Rule 2 — 2x2 blocks of one colour.
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const v = matrix.get(x, y);
      if (
        v === matrix.get(x + 1, y) &&
        v === matrix.get(x, y + 1) &&
        v === matrix.get(x + 1, y + 1)
      ) {
        score += 3;
      }
    }
  }

  // Rule 3 — finder-like patterns.
  // The 1:1:3:1:1 finder signature followed by four light modules, in either
  // direction along the row or the column.
  const finderLike = [true, false, true, true, true, false, true];
  const quiet = [false, false, false, false];
  const patterns = [
    [...finderLike, ...quiet],
    [...quiet, ...finderLike],
  ];
  const matches = (get: (i: number) => boolean, start: number) =>
    patterns.some((pattern) => {
      for (let i = 0; i < pattern.length; i++) {
        if (get(start + i) !== pattern[i]) return false;
      }
      return true;
    });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x + 11 <= size; x++) {
      if (matches((i) => matrix.get(i, y), x)) score += 40;
      if (matches((i) => matrix.get(y, i), x)) score += 40;
    }
  }

  // Rule 4 — deviation from an even balance of dark and light.
  let dark = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (matrix.get(x, y)) dark++;
  }
  const percent = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return score;
}

/** Builds a QR code matrix for the given text. */
export function createQrCode(text: string, ecl: Ecc = "M"): QrCode {
  const data = utf8Bytes(text);
  const version = chooseVersion(data.length, ecl);
  const codewords = buildCodewords(data, version, ecl);

  let best: Matrix | null = null;
  let bestMask = 0;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < 8; mask++) {
    const matrix = new Matrix(version * 4 + 17);
    drawFunctionPatterns(matrix, version);
    drawCodewords(matrix, codewords);
    applyMask(matrix, mask);
    drawFormatInfo(matrix, ecl, mask);
    const score = penaltyScore(matrix);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      best = matrix;
    }
  }

  return {
    version,
    size: (best as Matrix).size,
    modules: (best as Matrix).modules,
  };
}

/* -------------------------------------------------------------------------- */
/* SVG output                                                                  */
/* -------------------------------------------------------------------------- */

export interface QrSvgOptions {
  /** Module size in pixels, used for the viewBox. */
  moduleSize?: number;
  /** Quiet-zone width in modules. */
  quietZone?: number;
  /** Corner radius of the drawn modules, in modules. */
  radius?: number;
  /** Foreground colour. */
  foreground?: string;
  /** Background colour, or `null` for a transparent background. */
  background?: string;
  /** Error-correction level. A higher level scans more reliably. */
  ecl?: Ecc;
  title?: string;
}

/**
 * Renders the QR code as an SVG string.
 *
 * Drawing each module as a rounded path keeps the code crisp at any size and
 * matches the rest of the interface, which uses rounded geometry throughout.
 */
export function qrToSvg(text: string, options: QrSvgOptions = {}): string {
  const {
    moduleSize = 8,
    quietZone = 3,
    radius = 0.5,
    foreground = "#0B1220",
    background = "#FFFFFF",
    ecl = "M",
    title,
  } = options;

  const qr = createQrCode(text, ecl);
  const dimension = (qr.size + quietZone * 2) * moduleSize;

  const parts: string[] = [];
  // The drawing fills whatever box it is given, so the code is never scaled
  // past its viewBox or cropped by a smaller container on a phone.
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${dimension} ${dimension}" preserveAspectRatio="xMidYMid meet" role="img"${title ? ` aria-label="${escapeXml(title)}"` : ""}>`,
  );
  if (background) {
    parts.push(`<rect width="${dimension}" height="${dimension}" fill="${background}"/>`);
  }

  // Merge horizontal runs of dark modules into single rounded rectangles so
  // the output is compact and the joins are clean.
  const r = Math.min(radius, 0.5) * moduleSize;
  for (let y = 0; y < qr.size; y++) {
    let x = 0;
    while (x < qr.size) {
      if (!qr.modules[y][x]) {
        x++;
        continue;
      }
      let end = x;
      while (end + 1 < qr.size && qr.modules[y][end + 1]) end++;
      const px = (x + quietZone) * moduleSize;
      const py = (y + quietZone) * moduleSize;
      const w = (end - x + 1) * moduleSize;
      const h = moduleSize;
      parts.push(
        `<rect x="${px}" y="${py}" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${foreground}"/>`,
      );
      x = end + 1;
    }
  }

  parts.push("</svg>");
  return parts.join("");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
