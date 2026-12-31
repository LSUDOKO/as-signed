import { expect, it } from "vitest";
import { compare } from "../shared/compare";
import { replaceQuote, replayWindow, reviewKey } from "../src/check/review";

const signed = [
  { id: "a", text: "Yes. The team", start: 3, end: 5 },
  { id: "b", text: "meets at ten. Thanks.", start: 6, end: 8 },
];
const voiced = [{ id: "v", text: "The team meets on Thursday at ten.", start: 1, end: 4 }];

it("includes all matched signs and interpreter lag in replay", async () => {
  const result = await compare(signed, voiced, async () => JSON.stringify({ lines: [{
    spoken_line: "s1", signed_lines: ["v1", "v2"], kind: "number", spoken: voiced[0]!.text, signed: "The team meets at ten.",
  }] }), "to-asl");
  if (!result.ok) throw new Error(result.reason);
  const line = result.lines[0]!;
  expect(line.signedIds).toEqual(["a", "b"]);
  expect(replayWindow(line, signed, voiced)).toEqual({ start: 0.4, end: 8.6 });
  expect(replayWindow(line, [], [])).toBeNull();
  expect(reviewKey({ ...line, id: "new" })).toBe(reviewKey(line));
  expect(reviewKey({ ...line, signed: "Friday" })).not.toBe(reviewKey(line));
});

it("preserves other words and timing when editing part of a multi-segment quote", () => {
  expect(replaceQuote(signed, ["a", "b"], "The team meets at ten.", "It costs $$5.")).toEqual([
    { id: "a", text: "Yes. It costs $$5. Thanks.", start: 3, end: 8 },
  ]);
});
