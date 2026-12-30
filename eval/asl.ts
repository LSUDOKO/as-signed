/** Speech into signing: quiet on a faithful interpretation, and a note when a fact was changed or left out.  bun eval/asl.ts eval/asl-blind-2.json */
import { compare } from "../shared/compare";
import { sarvam } from "../shared/sarvam";
import type { Seg } from "../shared/types";

type Case = { id: string; spoken: string[]; signed: string[]; changed: boolean; what: string };
const file = process.argv[2] ?? "eval/asl-blind-2.json";
const cases: Case[] = await Bun.file(file).json();
const chat = sarvam(process.env.SARVAM_API_KEY!, 50_000);
const segs = (p: string, t: string[]): Seg[] => t.map((text, i) => ({ id: `${p}${i + 1}`, start: i * 4, end: i * 4 + 3, text }));
const rows: { c: Case; raised: string[]; failed?: string }[] = [];
const jobs = [...cases];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let c = jobs.shift(); c; c = jobs.shift()) {
    const r = await compare(segs("g", c.signed), segs("a", c.spoken), chat, "to-asl");
    rows.push({ c, raised: r.ok ? r.lines.filter((l) => l.kind !== "same").map((l) => `${l.kind}: "${l.voiced}" / "${l.signed}"`) : [], failed: r.ok ? undefined : r.reason });
  }
}));
rows.sort((a, b) => a.c.id.localeCompare(b.c.id));
const [changed, faithful] = [rows.filter((r) => r.c.changed && !r.failed), rows.filter((r) => !r.c.changed && !r.failed)];
for (const r of rows) {
  if (r.failed) console.log("NO ANSWER", r.c.id, r.failed);
  else if (!r.c.changed && r.raised.length) console.log("RAISED ON FAITHFUL", r.c.id, r.raised.join(" | "));
  else if (r.c.changed && !r.raised.length) console.log("MISSED", r.c.id, r.c.what);
}
const summary = {
  file, date: new Date().toISOString().slice(0, 10),
  caught: changed.filter((r) => r.raised.length).length, ofChanged: changed.length,
  falseAlarms: faithful.filter((r) => r.raised.length).length, ofFaithful: faithful.length, noAnswer: rows.filter((r) => r.failed).length,
  /** What each alert said, next to the change it should have found, so anyone can check that it is the same one. */
  alerts: rows.filter((r) => r.raised.length).map((r) => ({ id: r.c.id, change: r.c.what || "none: this was faithful", raised: r.raised })),
  missedIds: changed.filter((r) => !r.raised.length).map((r) => r.c.id), falseAlarmIds: faithful.filter((r) => r.raised.length).map((r) => r.c.id),
};
console.log({ ...summary, alerts: undefined });
await Bun.write(process.argv[3] ?? file.replace(".json", ".result.json"), JSON.stringify(summary, null, 2) + "\n");
