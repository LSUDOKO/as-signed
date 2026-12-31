/** Offline audit. See docs/REPLAY.md for the units, references and limitations. */
import assert from "node:assert/strict";
import { ALIGN, ALIGN_ASL, compare, VERIFY, VERIFY_ASL } from "../shared/compare";
import type { Chat, Seg, Way } from "../shared/types";
import type { Sample } from "../src/api";
import { replayWindow } from "../src/check/review";

const files = (pattern: string) => Array.from(new Bun.Glob(pattern).scanSync(".")).sort();
const ways: Way[] = ["to-voice", "to-asl"];

// Targets refer to authored pairs, indexed from 1. The interview contains two distinct
// changes in the same pair. Give credit for a fact only when the alert names it.
type Target = { pair: number; detail: string; quote: RegExp };
const targets: Record<string, Target[]> = {
  clinic: [
    { pair: 1, detail: "fifteen → fifty", quote: /\b(15|fifteen)\b/i },
    { pair: 3, detail: "until I speak with my wife", quote: /until .*wife/i },
  ],
  home: [],
  interview: [
    { pair: 3, detail: "led → helped", quote: /\bled\b/i },
    { pair: 3, detail: "five people", quote: /\b(5|five)\b/i },
    { pair: 4, detail: "written offer required", quote: /if .*writing/i },
  ],
  meeting: [{ pair: 2, detail: "Thursday omitted", quote: /Thursday/i }],
  school: [{ pair: 1, detail: "denial of behavior problem", quote: /(doesn't|does not).*behavio/i }],
};

async function recordedRows() {
  const rows = [];
  for (const file of files("public/samples/*.json")) {
    const scene: Sample & { way?: Way } = await Bun.file(file).json();
    const { id, script, voicing, compared, signed, voiced, way = "to-voice" } = scene;
    assert(targets[id] && compared.ok, file);
    assert.equal(script.length, voicing.length);
    // IRIS splits the second clinic pair (allergy and throat) into two.
    // ASR can merge or split speech. Use the signed segment map in both directions.
    const mapping = id === "clinic" ? [1, 2, 2, 3] : script.map((_, i) => i + 1);
    assert.equal(signed.segments.length, mapping.length);
    const alerts = compared.lines.filter((l) => l.kind !== "same");
    const assigned = new Set<string>();
    for (const [index, text] of script.entries()) {
      const pair = index + 1;
      const expected = targets[id].filter((t) => t.pair === pair);
      const parts = signed.segments.filter((_, i) => mapping[i] === pair);
      const observed = alerts.filter((l) => parts.some((s) => l.signedId === s.id)).map((l) => {
        assigned.add(l.id);
        const window = replayWindow(l, signed.segments, voiced.segments);
        assert(window, file);
        const check = (segments: Seg[], ids: string[], quote: string, highlight: string) => {
          const originals = ids.map((id) => {
            const seg = segments.find((s) => s.id === id);
            assert(seg && window.start <= seg.start && window.end >= seg.end, file);
            return seg.text;
          });
          assert(originals.join(" ").includes(quote) && quote.includes(highlight), file);
        };
        check(signed.segments, l.signedIds ?? [l.signedId], l.signed, l.signedKey);
        check(voiced.segments, l.voicedIds, l.voiced, l.voicedKey);
        const key = way === "to-asl" ? l.voicedKey : l.signedKey;
        return { key, kind: l.kind, signed: l.signed, voiced: l.voiced, window };
      });
      const missed = expected.filter((e) => !observed.some((a) => e.quote.test(a.key)));
      rows.push({ id, pair, way, script: text, voicing: voicing[index]!,
        expected: expected.map((e) => e.detail), observed, missed: missed.map((e) => e.detail) });
    }
    assert.equal(assigned.size, alerts.length, file);
  }
  return rows;
}

async function recordedScenes() {
  const rows = await recordedRows();
  const summary = ways.map((way) => {
    const pairs = rows.filter((r) => r.way === way);
    const faithful = pairs.filter((r) => !r.expected.length);
    const changed = pairs.flatMap((r) => r.expected).length;
    return { way, changed, highlighted: changed - pairs.flatMap((r) => r.missed).length,
      faithfulPairs: faithful.length, falseAlarms: faithful.filter((r) => r.observed.length).length };
  });
  return { summary, rows };
}

// Manually enumerated from the original scripts, independent of facts() and
// the readings. One substitute per explicit amount, date, time or duration.
const edits: Record<string, [string, string][]> = {
  m01: [["fifteen", "sixteen"]], m02: [["three", "four"]], m05: [["two", "three"]],
  m06: [["forty", "forty-one"]], w01: [["Two", "Three"]], w02: [["twelve", "thirteen"]],
  w03: [["January", "February"], ["fifth", "sixth"]], w05: [["Friday", "Saturday"], ["Monday", "Tuesday"]],
  w06: [["Tuesday", "Wednesday"]], s02: [["five", "six"]], l02: [["nine", "ten"]],
  h01: [["one thousand two hundred", "one thousand two hundred and one"], ["first", "second"]],
  h02: [["six", "seven"]], h03: [["March", "April"]], p03: [["three", "four"]],
};

// Accept just these display variants. The comparison's own number parser
// cannot serve as the reference for whether its highlights are correct.
const equivalents: Record<string, string> = {
  "15": "fifteen", "40": "forty", "5th": "fifth", "9:00": "nine",
  "$1,200": "one thousand two hundred", "in March": "March",
};
const names = (key: string, expected: string) =>
  (equivalents[key] ?? key).toLowerCase() === expected.toLowerCase();

// Neutral model control. Every source sentence is paired with the whole
// opposite side. Neither model pass proposes or endorses any change.
const neutral: Chat = async (system, user) => {
  if (system === VERIFY || system === VERIFY_ASL) {
    return JSON.stringify({ items: [...user.matchAll(/^(\d+)\. /gm)].map((m) => ({ n: Number(m[1]), answer: "same" })) });
  }
  assert(system === ALIGN || system === ALIGN_ASL);
  const [from, to] = system === ALIGN ? ["signed", "voiced"] : ["spoken", "signed"];
  const lines = [...user.matchAll(/^(s\d+): (.+)$/gm)].map(([, id, text]) => ({
    [from + "_line"]: id, [from]: text, [to + "_lines"]: ["v1"], kind: "same",
  }));
  assert(lines.length);
  return JSON.stringify({ lines });
};

type Reading = { id: string; signed: string; read: string };
const segment = (text: string): Seg[] => [{ id: "1", start: 0, end: 1, text }];

async function probeRows() {
  const clips: Reading[] = await Bun.file("eval/iris-readings.json").json();
  const rows = [];
  for (const way of ways) {
    for (const { id, signed, read } of clips) {
      const variants = [{ speech: signed, expected: "" }];
      for (const [before, after] of edits[id] ?? []) {
        assert.equal(signed.split(before).length, 2, id);
        variants.push({ speech: signed.replace(before, after), expected: way === "to-asl" ? after : before });
      }
      for (const { speech, expected } of variants) {
        for (const input of ["script", "iris"] as const) {
          const signing = input === "script" ? signed : read;
          const result = await compare(segment(signing), segment(speech), neutral, way);
          assert(result.ok, id);
          const alerts = result.lines.filter((l) => l.kind !== "same");
          const keys = alerts.map((l) => way === "to-asl" ? l.voicedKey : l.signedKey);
          const hit = !!expected && keys.some((k) => names(k, expected));
          rows.push({ id, way, input, signing, speech, expected, keys, hit });
        }
      }
    }
  }
  return rows;
}

async function ruleProbe() {
  const rows = await probeRows();
  const summary = ways.flatMap((way) => ["script", "iris"].map((input) => {
    const cases = rows.filter((r) => r.way === way && r.input === input);
    const changed = cases.filter((r) => r.expected);
    const faithful = cases.filter((r) => !r.expected);
    return { way, input, changed: changed.length, highlighted: changed.filter((r) => r.hit).length,
      otherAlertsOnly: changed.filter((r) => !r.hit && r.keys.length).length,
      faithful: faithful.length, falseAlarms: faithful.filter((r) => r.keys.length).length };
  }));
  return { summary, rows };
}

type Event = { t: number; text: string; type?: string };
type Session = { kind: "left-out" | "faithful"; weak?: number; alerts: Event[]; events: Event[] };

async function sessionRows() {
  const rows = [];
  for (const file of files("eval/live/**/*.json")) {
    const { kind, alerts, events, weak }: Session = await Bun.file(file).json();
    const batch = file.split("/").at(-2)!;
    const heard = events.filter((e) => e.type === "asr.transcript.done" && /Thursday/i.test(e.text));
    const titles = alerts.map((a) => {
      const title = a.text.split(" / ")[1];
      assert(title, file);
      const exact = kind === "left-out" && title === "Thursday";
      // The old low-resolution runs can overlap loops. Report delays only for
      // the final batch, where each alert has an unambiguous matching event.
      const last = batch === "live" && heard.findLast((e) => e.t <= a.t);
      const secondsFromAsr = exact && last ? Number((a.t - last.t).toFixed(1)) : null;
      return { title, exact, secondsFromAsr };
    });
    rows.push({ batch, file, kind, weakSamples: weak ?? null, heardThursday: heard.length, titles });
  }
  return rows;
}

async function liveSessions() {
  const rows = await sessionRows();
  const batches = ["before", "second", "live"];
  assert(rows.every((r) => batches.includes(r.batch)));
  const summary = batches.map((batch) => {
    const sessions = rows.filter((r) => r.batch === batch);
    const changed = sessions.filter((r) => r.kind === "left-out");
    const faithful = sessions.filter((r) => r.kind === "faithful");
    return { batch, changed: changed.length, highlighted: changed.filter((r) => r.titles.some((a) => a.exact)).length,
      faithful: faithful.length, falseAlarmSessions: faithful.filter((r) => r.titles.length).length,
      otherTitlesAcrossAllSessions: sessions.flatMap((r) => r.titles).filter((a) => !a.exact).length,
      secondsFromAsr: sessions.flatMap((r) => r.titles.flatMap((t) => t.secondsFromAsr ?? [])) };
  });
  return { summary, rows };
}

const result = { recorded: await recordedScenes(), rules: await ruleProbe(), live: await liveSessions() };
for (const [name, part] of Object.entries(result)) console.log(name, JSON.stringify(part.summary, null, 2));
const report = "eval/replay.result.json";
const data = JSON.stringify(result, null, 2) + "\n";
if (process.argv.includes("--write")) await Bun.write(report, data);
else assert(data === await Bun.file(report).text(), "Replay changed. Inspect the differences with bun eval/replay.ts --write and git diff.");
