/** Offline by default. With a server URL, send only the fictional text to the comparison service. */
import first from "./exchanges.json";
import unseen from "./unseen.json";
import assert from "node:assert/strict";
import type { Compared } from "../shared/types";

type Result = { id: string; comparison: Compared };
const endpoint = process.argv[2];
const cases = process.argv[3] === "unseen" ? unseen : first;
const rows: Result[] = [];
if (endpoint) {
  const segment = (id: string, text: string) => [{ id, text, start: 0, end: 4 }];
  for (const c of cases) {
    const res = await fetch(new URL("/api/compare", endpoint), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ way: "to-asl", signed: segment("s1", c.signed), voiced: segment("v1", c.speech) }),
    });
    if (!res.ok) throw new Error("Comparison unavailable, HTTP " + res.status);
    const comparison = await res.json() as Compared;
    rows.push({ id: c.id, comparison });
    console.error(c.id, comparison.ok ? "received" : "unavailable");
  }
  // Never overwrite the first pass.
  console.log(JSON.stringify(rows, null, 2));
} else {
  for (const [file, set, caught, falseAlarms] of [
    ["exchanges.first", first, 13, 5], ["exchanges.recheck", first, 22, 1], ["unseen.first", unseen, 15, 3],
  ] as const) {
    const responses = await Bun.file(import.meta.dir + "/" + file + ".json").json() as Result[];
    console.error(file);
    assert.deepEqual(score(set, responses), [caught, falseAlarms]);
  }
}

function score(cases: typeof first, rows: Result[]) {
  const counts: number[] = [];
  if (rows.length !== cases.length) throw new Error("Incomplete evaluation");
  for (const expected of ["changed", "faithful"]) {
    const group = cases.filter(c => c.expected === expected);
    let alerts = 0, unavailable = 0;
    for (const c of group) {
      const result = rows.find(r => r.id === c.id)?.comparison;
      if (!result) throw new Error("Missing result for " + c.id);
      if (!result.ok || !result.lines.length) { unavailable++; continue; }
      const alert = result.lines.some(l => l.kind !== "same");
      if (alert) alerts++;
      if (alert !== (expected === "changed")) console.error(c.id, alert ? "false alarm" : "miss");
    }
    console.error(expected, { total: group.length, alerts, unavailable });
    assert.equal(unavailable, 0, "Do not count missing responses as quiet");
    counts.push(alerts);
  }
  return counts;
}
if (endpoint) score(cases, rows);
