import { describe, expect, it } from "vitest";
import {
  hashString,
  hashStringToHex,
  hashStringToUint32,
  hashStrings
} from "../src/index.js";

describe("hashString", () => {
  it("hashes an empty string with seed zero", () => {
    expect(hashString("")).toEqual({
      value: 0,
      hex: "00000000",
      base36: "0",
      seed: 0,
      bytes: 0
    });
  });

  it("matches known MurmurHash3 x86_32 vectors for ASCII strings", () => {
    expect(hashStringToUint32("hello")).toBe(613153351);
    expect(hashStringToHex("hello")).toBe("248bfa47");
    expect(hashStringToHex("hello", { seed: 1 })).toBe("bb4abcad");
  });

  it("matches independent MurmurHash3 x86_32 string vectors", () => {
    const seed = 0x9747b28c;

    expect(hashStringToHex("", { seed: 1 })).toBe("514e28b7");
    expect(hashStringToHex("", { seed: 0xffffffff })).toBe("81f16f39");
    expect(hashStringToHex("\0\0\0\0")).toBe("2362f9de");
    expect(hashStringToHex("aaaa", { seed })).toBe("5a97808a");
    expect(hashStringToHex("aaa", { seed })).toBe("283e0130");
    expect(hashStringToHex("aa", { seed })).toBe("5d211726");
    expect(hashStringToHex("a", { seed })).toBe("7fa09ea6");
    expect(hashStringToHex("abcd", { seed })).toBe("f0478627");
    expect(hashStringToHex("abc", { seed })).toBe("c84a62dd");
    expect(hashStringToHex("ab", { seed })).toBe("74875592");
    expect(hashStringToHex("Hello, world!", { seed })).toBe("24884cba");
    expect(hashStringToHex("ππππππππ", { seed })).toBe("d58063c1");
    expect(hashStringToHex("a".repeat(256), { seed })).toBe("37405bdc");
    expect(hashStringToHex("abc")).toBe("b3dd93fa");
    expect(hashStringToHex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")).toBe("ee925b90");
    expect(hashStringToHex("The quick brown fox jumps over the lazy dog", { seed })).toBe("2fa826cd");
  });

  it("hashes UTF-8 bytes rather than UTF-16 code units", () => {
    const result = hashString("café");

    expect(result.bytes).toBe(5);
    expect(result.hex).toBe("241c0f08");
  });

  it("normalizes negative seeds as unsigned 32-bit integers", () => {
    expect(hashString("seeded", { seed: -1 }).seed).toBe(4294967295);
    expect(hashString("seeded", { seed: 4294967295 }).hex).toBe(
      hashString("seeded", { seed: -1 }).hex
    );
  });

  it("rejects non-integer seeds", () => {
    expect(() => hashString("x", { seed: 1.5 })).toThrow(TypeError);
    expect(() => hashString("x", { seed: Number.NaN })).toThrow(TypeError);
  });

  it("can cap byte length for untrusted input", () => {
    expect(hashString("é", { maxBytes: 2 }).bytes).toBe(2);
    expect(() => hashString("é", { maxBytes: 1 })).toThrow(RangeError);
    expect(() => hashString("x", { maxBytes: -1 })).toThrow(TypeError);
  });

  it("rejects non-string input", () => {
    expect(() => hashString(12 as unknown as string)).toThrow(TypeError);
  });
});

describe("hashStrings", () => {
  it("preserves inputs in batch results", () => {
    expect(hashStrings(["alpha", "beta"], { seed: 7 })).toEqual([
      {
        input: "alpha",
        value: 3631800979,
        hex: "d878e293",
        base36: "1o2a3kj",
        seed: 7,
        bytes: 5
      },
      {
        input: "beta",
        value: 877443716,
        hex: "344cba84",
        base36: "eienwk",
        seed: 7,
        bytes: 4
      }
    ]);
  });

  it("handles an empty batch", () => {
    expect(hashStrings([])).toEqual([]);
  });

  it("rejects non-array batch input", () => {
    expect(() => hashStrings("alpha" as unknown as string[])).toThrow(TypeError);
  });
});
