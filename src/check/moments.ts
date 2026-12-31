import type { Line } from "../../shared/types";

/** Seconds since recording began. Only an automatic alert has two machine readings. */
export type Moment = { start: number; end: number; at: number } & (
  | { kind: "alert"; line: Line }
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
  return (m.kind === "bookmark" ? "Your bookmark" : m.kind === "gap" ? "Weak video" : "Alert") + " at " + clock(m.at);
}
