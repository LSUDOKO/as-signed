import { describe, expect, it } from "vitest";
import { bookmark, momentTitle, noteGap, type Moment } from "../src/check/moments";

describe("private review timeline", () => {
  it("allows interpreter lag and never seeks before the recording", () => {
    expect(bookmark(3)).toEqual({ kind: "bookmark", start: 0, at: 3, end: 11 });
    expect(bookmark(65.2).start).toBeCloseTo(53.2);
    expect(momentTitle(bookmark(65.2))).toBe("Your bookmark at 1:05");
  });

  it("preserves a manual bookmark during a sustained video interruption", () => {
    const moments: Moment[] = [];
    noteGap(moments, 2, 9);
    moments.push(bookmark(3));
    noteGap(moments, 4, 9);
    noteGap(moments, 30, 9);
    expect(moments).toEqual([
      { kind: "gap", at: 2, start: 0, end: 13 },
      bookmark(3),
      { kind: "gap", at: 30, start: 21, end: 39 },
    ]);
  });
});
