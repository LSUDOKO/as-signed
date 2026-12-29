import { describe, expect, it } from "vitest";
import { withDuration } from "../src/check/webm";

const hex = (s: string) => new Uint8Array(s.replace(/\s/g, "").match(/../g)!.map((h) => parseInt(h, 16)));
const show = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
// Info with only a TimecodeScale of 1,000,000 (milliseconds), then the start of the tracks.
const scale = "2ad7b1 83 0f4240";

describe("withDuration", () => {
  it("adds the length and corrects the size around it", () => {
    const out = show(withDuration(hex(`1549a966 87 ${scale} 1654ae6b`), 2500));
    expect(out).toBe(`1549a966 0100000000000012 448988 40a3880000000000 ${scale} 1654ae6b`.replace(/\s/g, ""));
  });
  it("replaces a length that is already there", () => {
    const out = show(withDuration(hex(`1549a966 92 ${scale} 448988 0000000000000000 1654ae6b`), 2500));
    expect(out).toBe(`1549a966 92 ${scale} 448988 40a3880000000000 1654ae6b`.replace(/\s/g, ""));
  });
  it("leaves other files alone", () => expect(show(withDuration(hex("0011223344"), 5))).toBe("0011223344"));
});
