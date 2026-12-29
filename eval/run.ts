/** Does the comparison stay quiet on faithful voicing and speak up on a changed one?  bun eval/run.ts eval/heldout.json */
import { compare } from "../shared/compare";
import { sarvam } from "../shared/sarvam";
import type { Seg } from "../shared/types";

type Case = { id: string; source: string | string[]; faithful: string | string[]; slip: string | string[]; type: string };
const file = process.argv[2] ?? "eval/heldout.json";
const cases: Case[] = await Bun.file(file).json();
const chat = sarvam(process.env.SARVAM_API_KEY!, 50_000);
const segs = (p: string, t: string | string[]): Seg[] => [t].flat().map((text, i) => ({ id: `${p}${i + 1}`, start: i * 4, end: i * 4 + 3, text }));

const jobs = cases.flatMap((c) => (["faithful", "slip"] as const).map((side) => ({ c, side })));
const rows: { id: string; side: string; type: string; raised: string[]; failed?: string }[] = [];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const r = await compare(segs("s", j.c.source), segs("v", j.c[j.side]), chat);
      rows.push({ id: j.c.id, side: j.side, type: j.c.type, raised: r.ok ? r.lines.filter((l) => l.kind !== "same").map((l) => `${l.kind}: "${l.signed}" / "${l.voiced}"`) : [], failed: r.ok ? undefined : r.reason });
    }
  }),
);
rows.sort((a, b) => a.id.localeCompare(b.id));
const failed = rows.filter((r) => r.failed);
const quiet = rows.filter((r) => r.side === "faithful" && !r.failed);
const loud = rows.filter((r) => r.side === "slip" && !r.failed);
const falseAlarms = quiet.filter((r) => r.raised.length);
const missed = loud.filter((r) => !r.raised.length);
for (const r of falseAlarms) console.log("RAISED ON FAITHFUL", r.id, r.raised.join(" | "));
for (const r of missed) console.log("MISSED", r.id, r.type);
for (const r of failed) console.log("NO ANSWER", r.id, r.side, r.failed);
const summary = { file, date: new Date().toISOString().slice(0, 10), pairs: cases.length, caught: loud.length - missed.length, ofChanged: loud.length, falseAlarms: falseAlarms.length, ofFaithful: quiet.length, noAnswer: failed.length, missedIds: missed.map((r) => r.id), falseAlarmIds: falseAlarms.map((r) => r.id) };
console.log(summary);
await Bun.write(process.argv[3] ?? file.replace(".json", ".result.json"), JSON.stringify(summary, null, 2) + "\n");
