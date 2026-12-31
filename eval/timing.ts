// Reconstruct the last-three-phrases display logged by eval/live.ts.
// IDs are absent. Only new, unparenthesized final strings can advance the check.
import { earlyDay, LAG_ASL, SETTLE } from "../src/check/live.ts";
import type { Seg } from "../shared/types";

type Event = { t: number; type: string; text?: string };
for (const file of [...new Bun.Glob("eval/live/*.json").scanSync(".")].sort()) {
  const { events, watched, weak }: { events: Event[]; watched: number; weak: number } = await Bun.file(file).json();
  if (weak) { console.log(file, "weak connection, skipped"); continue; }
  const speech: Seg[] = [], signed: Seg[] = [];
  const seen = new Set<string>();
  let draft = "";
  const queue = events.filter(e => e.type === "slr.transcript.delta" || e.type === "asr.transcript.done");
  const results = [];
  for (let t = 0; t <= watched; t += 0.25) {
    while (queue.length && queue[0]!.t <= t) {
      const e = queue.shift()!;
      if (!e.text) continue;
      const seg = (text: string): Seg => ({ text, start: e.t, end: e.t, id: String(e.t) });
      if (e.type === "asr.transcript.done") speech.push(seg(e.text));
      else {
        const parts = e.text.split(" | ");
        draft = parts.slice(-2).join(" ");
        for (const part of parts) {
          if (part.startsWith("(") || signed.slice(-4).some(s => s.text === part)) continue;
          signed.push(seg(part));
        }
      }
    }
    for (const [i, s] of speech.entries()) {
      if (seen.has(s.id) || s.end < SETTLE || t - s.end >= LAG_ASL) continue;
      const day = earlyDay(s, speech[i + 1], signed, draft, t);
      if (day) {
        seen.add(s.id);
        results.push({ day, eligibleAfterSpeech: +(t - s.end).toFixed(2) });
      }
    }
  }
  console.log(file, JSON.stringify(results));
}
