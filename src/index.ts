export interface HashStringOptions {
  readonly seed?: number;
  readonly maxBytes?: number;
}

export interface HashStringResult {
  readonly value: number;
  readonly hex: string;
  readonly base36: string;
  readonly seed: number;
  readonly bytes: number;
}

export interface BatchHashStringResult extends HashStringResult {
  readonly input: string;
}

const encoder = new TextEncoder();

export function hashString(input: string, options: HashStringOptions = {}): HashStringResult {
  assertString(input);

  const seed = normalizeSeed(options.seed);
  const bytes = encoder.encode(input);
  assertMaxBytes(bytes.length, options.maxBytes);
  const value = murmurHash3X86_32(bytes, seed);

  return {
    value,
    hex: toHex(value),
    base36: value.toString(36),
    seed,
    bytes: bytes.length
  };
}

export function hashStringToUint32(input: string, options: HashStringOptions = {}): number {
  return hashString(input, options).value;
}

export function hashStringToHex(input: string, options: HashStringOptions = {}): string {
  return hashString(input, options).hex;
}

export function hashStrings(
  inputs: readonly string[],
  options: HashStringOptions = {}
): BatchHashStringResult[] {
  if (!Array.isArray(inputs)) {
    throw new TypeError("inputs must be an array of strings");
  }

  return inputs.map((input) => ({
    input,
    ...hashString(input, options)
  }));
}

function murmurHash3X86_32(bytes: Uint8Array, seed: number): number {
  let hash = seed >>> 0;
  const blockCount = Math.floor(bytes.length / 4);

  for (let index = 0; index < blockCount; index += 1) {
    const offset = index * 4;
    let block =
      (bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24);

    block = Math.imul(block, 0xcc9e2d51);
    block = rotateLeft32(block, 15);
    block = Math.imul(block, 0x1b873593);

    hash ^= block;
    hash = rotateLeft32(hash, 13);
    hash = (Math.imul(hash, 5) + 0xe6546b64) | 0;
  }

  let tail = 0;
  const tailOffset = blockCount * 4;
  const tailLength = bytes.length & 3;

  if (tailLength === 3) {
    tail ^= (bytes[tailOffset + 2] ?? 0) << 16;
  }

  if (tailLength >= 2) {
    tail ^= (bytes[tailOffset + 1] ?? 0) << 8;
  }

  if (tailLength >= 1) {
    tail ^= bytes[tailOffset] ?? 0;
    tail = Math.imul(tail, 0xcc9e2d51);
    tail = rotateLeft32(tail, 15);
    tail = Math.imul(tail, 0x1b873593);
    hash ^= tail;
  }

  hash ^= bytes.length;
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;

  return hash >>> 0;
}

function rotateLeft32(value: number, shift: number): number {
  return (value << shift) | (value >>> (32 - shift));
}

function normalizeSeed(seed: number | undefined): number {
  if (seed === undefined) {
    return 0;
  }

  if (!Number.isInteger(seed) || !Number.isFinite(seed)) {
    throw new TypeError("seed must be a finite integer");
  }

  return seed >>> 0;
}

function assertMaxBytes(byteLength: number, maxBytes: number | undefined): void {
  if (maxBytes === undefined) return;
  if (!Number.isFinite(maxBytes) || !Number.isInteger(maxBytes) || maxBytes < 0) {
    throw new TypeError("maxBytes must be a non-negative finite integer");
  }
  if (byteLength > maxBytes) {
    throw new RangeError("input exceeds the configured maxBytes limit");
  }
}

function toHex(value: number): string {
  return value.toString(16).padStart(8, "0");
}

function assertString(input: string): void {
  if (typeof input !== "string") {
    throw new TypeError("input must be a string");
  }
}
