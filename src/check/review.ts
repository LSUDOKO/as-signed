import type { Line, Seg, Way } from "../../shared/types";

export type Decision = "fine" | "clarified" | { reply: string };

/** Rechecking can renumber lines or split a segment. Never carry a decision onto changed words. */
export const reviewKey = (l: Line) =>
  JSON.stringify([l.signedIds ?? [l.signedId], l.voicedIds, l.signed, l.voiced, l.kind, l.signedKey, l.voicedKey]);

export function decisionLabel(choice: Decision, way: Way) {
  if (typeof choice === "object") return "I confirmed the typed reply.";
  if (choice === "clarified") return "I checked this with the room.";
  return way === "to-asl" ? "I saw it signed." : "The voicing is fine.";
}

/** Use both clocks so that the replay includes interpreter lag. Ignore untimed text. */
export function replayWindow(line: Line, signed: Seg[], voiced: Seg[]) {
  const parts = [
    ...signed.filter((s) => (line.signedIds ?? [line.signedId]).includes(s.id)),
    ...voiced.filter((s) => line.voicedIds.includes(s.id)),
  ].filter((s) => s.end > s.start);
  if (!parts.length) return null;
  return {
    start: Math.max(0, Math.min(...parts.map((s) => s.start)) - 0.6),
    end: Math.max(...parts.map((s) => s.end)) + 0.6,
  };
}

export const askFor = (l: Line) => `Could you sign that again, please? I’d like to check this part: “${l.kind === "same" ? l.voiced : l.voicedKey || l.voiced}”`;

/** Only unresolved questions, with no unrelated transcript or identifying session details. */
export function questions(lines: Line[], way: Way) {
  return ["Could we check these details together? The automatic reading may be wrong.", "",
    ...lines.map((l, i) => `${i + 1}. ${way === "to-asl" ? askFor(l) : `Could we confirm what was voiced for “${l.signed}”?`}`),
  ].join("\n");
}

/** Correct just the quoted words, retaining surrounding sentences, timing and literal $ signs. */
export function replaceQuote(source: Seg[], ids: string[], quote: string, text: string) {
  const parts = [...new Set(ids)].map((id) => source.find((s) => s.id === id)).filter((s): s is Seg => !!s);
  const first = parts[0];
  if (!first) return source;
  const together = parts.map((s) => s.text).join(" ");
  const edited = together.replace(quote, () => text);
  return source.filter((s) => s === first || !parts.includes(s)).map((s) =>
    s === first ? { ...s, text: edited, end: Math.max(...parts.map((p) => p.end)) } : s);
}
