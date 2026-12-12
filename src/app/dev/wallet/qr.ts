/**
 * Codificador QR mínimo para el simulador: modo byte, corrección L, versiones
 * 1 a 10 (hasta 271 bytes) y máscara fija. Evita sumar una dependencia para una
 * pantalla que solo existe en local.
 */
const ECC_PER_BLOCK = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
const BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4];

function rawCodewords(version: number) {
  let modules = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    modules -= (25 * align - 10) * align - 55;
    if (version >= 7) modules -= 36;
  }
  return Math.floor(modules / 8);
}

function gfMultiply(x: number, y: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function reedSolomon(data: number[], degree: number) {
  const divisor = Array<number>(degree).fill(0);
  divisor[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      divisor[j] = gfMultiply(divisor[j], root);
      if (j + 1 < degree) divisor[j] ^= divisor[j + 1];
    }
    root = gfMultiply(root, 2);
  }

  const result = Array<number>(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift()!;
    result.push(0);
    divisor.forEach((coef, i) => (result[i] ^= gfMultiply(coef, factor)));
  }
  return result;
}

function encodeCodewords(bytes: Uint8Array, version: number) {
  const raw = rawCodewords(version);
  const eccLength = ECC_PER_BLOCK[version - 1];
  const blockCount = BLOCKS[version - 1];
  const capacity = raw - eccLength * blockCount;

  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(4, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((byte) => push(byte, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity * 8; pad ^= 0xec ^ 0x11) {
    push(pad, 8);
  }

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  }

  const shortBlocks = blockCount - (raw % blockCount);
  const shortLength = Math.floor(raw / blockCount) - eccLength;
  const blocks: number[][] = [];
  for (let i = 0, offset = 0; i < blockCount; i++) {
    const length = shortLength + (i < shortBlocks ? 0 : 1);
    blocks.push(data.slice(offset, offset + length));
    offset += length;
  }

  const result: number[] = [];
  for (let i = 0; i <= shortLength; i++) {
    for (const block of blocks) if (i < block.length) result.push(block[i]);
  }
  const eccBlocks = blocks.map((block) => reedSolomon(block, eccLength));
  for (let i = 0; i < eccLength; i++) {
    for (const ecc of eccBlocks) result.push(ecc[i]);
  }
  return result;
}

/** Matriz del QR: `true` es un módulo oscuro. */
export function createQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  const fits = (v: number) =>
    4 + (v < 10 ? 8 : 16) + bytes.length * 8 <=
    (rawCodewords(v) - ECC_PER_BLOCK[v - 1] * BLOCKS[v - 1]) * 8;
  while (version <= 10 && !fits(version)) version++;
  if (version > 10) throw new Error("Texto demasiado largo para el QR");

  const size = version * 4 + 17;
  const dark = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false),
  );
  const reserved = dark.map((row) => [...row]);
  const set = (x: number, y: number, value: boolean) => {
    dark[y][x] = value;
    reserved[y][x] = true;
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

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
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, distance !== 2 && distance !== 4);
      }
    }
  }

  if (version > 1) {
    const positions =
      version < 7
        ? [6, size - 7]
        : [6, Math.floor((size - 7 + 6) / 4) * 2, size - 7];
    const last = positions.length - 1;
    positions.forEach((cx, i) =>
      positions.forEach((cy, j) => {
        const onFinder =
          (i === 0 && j === 0) ||
          (i === 0 && j === last) ||
          (i === last && j === 0);
        if (onFinder) return;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const distance = Math.max(Math.abs(dx), Math.abs(dy));
            set(cx + dx, cy + dy, distance !== 1);
          }
        }
      }),
    );
  }

  // Formato: corrección L (01) y máscara 0.
  const format = 1 << 3;
  let remainder = format;
  for (let i = 0; i < 10; i++) {
    remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
  }
  const formatBits = ((format << 10) | remainder) ^ 0x5412;
  const formatBit = (i: number) => ((formatBits >>> i) & 1) !== 0;
  for (let i = 0; i <= 5; i++) set(8, i, formatBit(i));
  set(8, 7, formatBit(6));
  set(8, 8, formatBit(7));
  set(7, 8, formatBit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, formatBit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, formatBit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, formatBit(i));
  set(8, size - 8, true);

  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const versionBits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const bit = ((versionBits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, bit);
      set(b, a, bit);
    }
  }

  const codewords = encodeCodewords(bytes, version);
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < size; vertical++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vertical : vertical;
        if (reserved[y][x]) continue;
        const bit =
          index < codewords.length * 8 &&
          ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) === 1;
        dark[y][x] = bit !== ((x + y) % 2 === 0);
        index++;
      }
    }
  }

  return dark;
}
