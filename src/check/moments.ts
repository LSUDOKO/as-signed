import type { Line } from "../../shared/types";

/** Seconds since recording began. Only an automatic alert has two machine readings. */
export type Moment = { start: number; end: number; at: number } & (
  | { kind: "alert" | "question" | "resolved"; line: Line; reply?: string }
  | { kind: "bookmark" | "gap"; line?: never }
);

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Include the lead-in and room for interpretation after the user taps.
export const bookmark = (at: number): Moment => ({ kind: "bookmark", at, start: Math.max(0, at - 12), end: at + 8 });

/** Adjacent weak video samples belong to one interruption, including the lag buffer. */
export function noteGap(moments: Moment[], at: number, buffer: number) {
  const previous = moments.findLast((m) => m.kind === "gap");
  if (previous && previous.end >= at) previous.end = Math.max(previous.end, at + buffer);
  else moments.push({ kind: "gap", at, start: Math.max(0, at - buffer), end: at + buffer });
}

export function momentTitle(m: Moment) {
  return (m.kind === "bookmark" ? "Your bookmark" : m.kind === "gap" ? "Weak video" : m.kind === "question" ? "Open question" : m.kind === "resolved" ? "Answered question" : "Alert") + " at " + clock(m.at);
}


/** Keep a signer's decision independent of any second machine reading. */
export function toggleQuestion(moments: Moment[], target: Moment, reply?: string): Moment[] {
  return moments.map(m => {
    if (m !== target || !m.line) return m;
    if (m.kind === "question") return { ...m, kind: "resolved", reply: reply?.trim() || undefined };
    // A held alert can become a question. Reopening forgets any old reply.
    const { reply: _old, ...rest } = m;
    return { ...rest, kind: "question" };
  });
}


export const confirmedReplies = (moments: Moment[]) =>
  moments.flatMap(m => m.kind === "resolved" && m.reply ? [m.reply] : []);

export type Mark = { answer: "right" | "wrong" | "unsure"; inTime?: boolean };

/** What the person who was there decided. A miss that nobody looked for is unknown, not zero. */
export function tally(marks: (Mark | undefined)[], missed: number | null) {
  const of = (answer: Mark["answer"]) => marks.filter(m => m?.answer === answer).length;
  const timed = marks.filter(m => m?.answer === "right" && m.inTime !== undefined);
  return { flagged: marks.length, right: of("right"), wrong: of("wrong"), unsure: of("unsure"), open: marks.filter(m => !m).length,
    inTime: timed.filter(m => m?.inTime).length, timed: timed.length, missed };
}

export const tallyText = (t: ReturnType<typeof tally>, time: string, way: "to-asl" | "to-voice", signer: string) => [
  "As Signed: one live session, checked by the person who used it",
  `Direction: ${way === "to-asl" ? "speech into signing" : "signing into speech"}`,
  `Who signed: ${signer}`,
  `Time live: ${time}`,
  `Details flagged: ${t.flagged}`,
  `Right: ${t.right}`,
  `Wrong: ${t.wrong}`,
  `Not sure: ${t.unsure}`,
  `Not checked: ${t.open}`,
  `Could ask in time: ${t.inTime} of ${t.timed} checked for timing`,
  `Timing not checked: ${t.right - t.timed}`,
  `Missed: ${t.missed ?? "not checked"}`,
  "These are one person's answers. One session is not an accuracy rate.",
].join("\n");
