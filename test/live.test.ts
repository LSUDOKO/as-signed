import { expect, it } from "vitest";
import { orElse } from "../shared/sarvam";
import type { Line } from "../shared/types";
import { arrivedLate, backoff, earlyDay, faint, LAG, locking, oncePerSentence, readAs, ready, since, weak } from "../src/check/live";

it("shows a changed fact at once and gives a missing one time to arrive", () => {
  expect(ready("same", 0)).toBe("done");
  expect(ready("number", 0)).toBe("show");
  expect(ready("opposite", 0)).toBe("show");
  expect(ready("missing", LAG - 1)).toBe("wait");
  expect(ready("condition", LAG + 1)).toBe("show");
});

it("passes a phrase on once, when it is final, and keeps a number the final text dropped", () => {
  const read = locking();
  const a = { id: "a", start: 0, end: 1, text: "The meeting" };
  expect(read([{ ...a, status: "final" }, { id: "b", start: 1, end: 4, text: "will be at 10 o'clock.", status: "tentative" }], 5)).toMatchObject([{ id: "a" }]);
  expect(read([{ ...a, status: "final" }, { id: "c", start: 1, end: 4, text: "If you can't come, please send", status: "final" }], 7)).toMatchObject([{ text: "will be at 10 o'clock." }, { id: "c" }]);
  expect(read([{ ...a, status: "final" }], 8)).toEqual([]);
});

// Taken from eval/live/: the reading of one real session.
const line = (id: string, spokenId: string, voiced: string, signed: string): Line => ({ id, signedId: "", signed, voicedIds: [spokenId], voiced, kind: "number", signedKey: "", voicedKey: "Thursday" });

it("raises one spoken sentence once", () => {
  const said = "The team meeting moves to Thursday at 10:00.";
  const lines = [{ ...line("0", "a", said, ""), kind: "same" as const }, line("1", "a", said, "It will be at 10 a.m."), line("2", "a", said, "at 10am."), line("3", "b", "Bring 2 copies.", "")];
  expect(oncePerSentence(lines).map((l) => l.id)).toEqual(["1", "3"]);
  const both = [line("1", "a", said, ""), { ...line("2", "a", said, ""), voicedKey: "10:00" }];
  expect(oncePerSentence(both).map((l) => l.voicedKey)).toEqual(["Thursday, 10:00"]);
});

it("shows only the part of the reading that is about the same thing", () => {
  expect(readAs(line("1", "a", "And bring 2 copies of the report.", "me an email, and bring a copy of the report. me an email, and bring a copy of the report. Thank you."))).toBe("me an email, and bring a copy of the report.");
  expect(readAs(line("1", "a", "Come on Friday.", "Thank you."))).toBe("Thank you.");
});

it("does not trust a picture that the connection has shrunk", () => {
  const sent = { type: "outbound-rtp", framesPerSecond: 30, frameHeight: 480, qualityLimitationReason: "none" };
  expect(weak(sent, 480)).toBe(false);
  expect(weak({ ...sent, frameHeight: 240, qualityLimitationReason: "bandwidth" }, 480)).toBe(true);
  expect(weak({ ...sent, frameHeight: 360, qualityLimitationReason: "bandwidth" }, 480)).toBe(true);
  expect(weak({ ...sent, framesPerSecond: 9, qualityLimitationReason: "bandwidth" }, 480)).toBe(true);
  // A paused call tab sends few frames, and nothing is wrong with the connection.
  expect(weak({ ...sent, framesPerSecond: 1 }, 480)).toBe(false);
});

it("two copies read as a copy is a known slip, and anything else is not", () => {
  const of = (voiced: string, signed: string) => faint({ id: "1", signedId: "", signed, signedKey: "", voicedIds: ["a"], voiced, voicedKey: "", kind: "number" });
  expect(of("And bring 2 copies of the report.", "and bring a copy of the report.")).toBe(true);
  expect(of("And bring two copies of the report.", "Bring one copy.")).toBe(true);
  expect(of("And bring 2 copies of the report.", "Thank you for coming.")).toBe(false);
  expect(of("Bring 2 copies on Thursday.", "Bring a copy.")).toBe(false);
  expect(of("Take 2 tablets.", "Take a tablet.")).toBe(false);
  expect(of("Bring 3 copies.", "Bring a copy.")).toBe(false);
});

it("a day that was signed for something else long ago does not hide a new one", () => {
  const seg = (id: string, at: number) => ({ id, text: "Thursday", start: at, end: at });
  expect(since([seg("old", 10), seg("near", 90), seg("new", 104)], [seg("said", 100)]).map((s) => s.id)).toEqual(["near", "new"]);
});

it("checks a weekday early only after a final number and a distinct word from the next sentence", () => {
  const seg = (text: string, end: number, id = "s") => ({ text, start: end, end, id });
  const speech = seg("Return Monday at nine.", 10);
  const next = seg("Bring the receipt.", 12);
  const check = (s: ReturnType<typeof seg>, draft = "", now = 15) => earlyDay(speech, next, [s], draft, now);
  const locked = seg("Return at 9:00. Bring the receipt.", 14);
  expect(check(locked)).toBe("monday");
  expect(check(locked, "", 14.9)).toBeUndefined();
  expect(check(locked, "Mondays")).toBeUndefined();
  expect(check(seg(locked.text, 9))).toBeUndefined();
  expect(check(seg(locked.text, 14, "draft-9"))).toBeUndefined();
  expect(check(seg("Bring the receipt at nine.", 14))).toBeUndefined();
  expect(check(seg("Return at eight. Bring the receipt.", 14))).toBeUndefined();
  expect(check(seg("Return Monday at nine. Bring the receipt.", 14))).toBeUndefined();
  expect(check(seg("Return at nine.", 14), "Bring the receipt.")).toBeUndefined();
});

it("reads again only when the missing fact itself arrived during the check", () => {
  const seg = (text: string) => ({ id: text, start: 0, end: 0, text });
  const day = line("1", "a", "The team meeting moves to Thursday at 10:00.", "It will be at 10 a.m.");
  const sent = [seg("It will be at 10 a.m.")];
  expect(arrivedLate(day, sent, [...sent, seg("It is on Thursday.")])).toBe(true);
  expect(arrivedLate(day, sent, [...sent, seg("Bring two copies.")])).toBe(false);
  // It was already there when we asked, so the comparison has judged it.
  expect(arrivedLate(day, [...sent, seg("Lunch is Thursday.")], [...sent, seg("Lunch is Thursday.")])).toBe(false);
});

it("asks a failing service less often, but never gives up", () => {
  expect([1, 2, 3, 4, 5, 50].map(backoff)).toEqual([1, 2, 4, 8, 15, 15]);
});

it("stays with the spare model for the rest of a live comparison", async () => {
  let tried = 0;
  const down = async () => { tried++; throw new Error("busy"); };
  const spare = async () => "spare";
  const now = orElse(down, spare, true);
  expect([await now("", ""), await now("", "")]).toEqual(["spare", "spare"]);
  expect(tried).toBe(1);
  const recorded = orElse(down, spare);
  await recorded("", ""); await recorded("", "");
  expect(tried).toBe(3);
});
