import { describe, expect, it } from "vitest";
import { confirmedReplies, toggleQuestion, bookmark, momentTitle, noteGap, tally, tallyText, type Moment } from "../src/check/moments";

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

it("keeps held alerts separate from confirmed replies and forgets a reopened answer", () => {
  const alert: Moment = { ...bookmark(4), kind: "alert", line: {
    id: "a", signedId: "s", signed: "Monday", voicedIds: ["v"], voiced: "Tuesday",
    signedKey: "Monday", voicedKey: "Tuesday", kind: "number",
  } };
  const mark = bookmark(8);
  const open = toggleQuestion([alert, mark], alert);
  expect(open[0]?.kind).toBe("question");
  expect(open[1]).toBe(mark);
  const resolved = toggleQuestion(open, open[0]!, " Monday at noon ");
  expect(confirmedReplies(resolved)).toEqual(["Monday at noon"]);
  const again = toggleQuestion(resolved, resolved[0]!);
  expect(confirmedReplies(again)).toEqual([]);
  expect(JSON.stringify(again)).not.toContain("noon");
  expect(confirmedReplies(toggleQuestion(again, again[0]!))).toEqual([]);
});

it("counts what the person decided and never reports an unchecked miss as zero", () => {
  const counts = tally([{ answer: "right", inTime: true }, { answer: "right" }, { answer: "wrong", inTime: true }, { answer: "unsure" }, undefined], null);
  expect(counts).toEqual({ flagged: 5, right: 2, wrong: 1, unsure: 1, open: 1, inTime: 1, timed: 1, missed: null });
  const mixed = tally([{ answer: "right", inTime: false }, { answer: "right" }], null);
  expect(tallyText(mixed, "0:30", "to-voice", "not stated")).toContain("Could ask in time: 0 of 1 checked for timing\nTiming not checked: 1");
  expect(tallyText(counts, "2:10", "to-asl", "a person")).toContain("Missed: not checked");
  expect(tallyText(tally([], 0), "2:10", "to-voice", "not stated")).toContain("Missed: 0");
});
