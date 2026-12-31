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
