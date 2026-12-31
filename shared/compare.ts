import { facts } from "./numbers";
import type { Chat, Compared, Kind, Line, Seg, Way } from "./types";

const KINDS: Kind[] = ["same", "number", "opposite", "condition", "thing", "missing"];

export const ALIGN = `You line up two English texts from one interpreted conversation. SIGNED is what a Deaf person said in sign language. VOICED is what an interpreter said aloud for them. Both are lists of numbered lines.
Interpreters rephrase freely. Different words, order, politeness, tense, or he/she/it are NOT differences.
Split each SIGNED line into its separate statements. For each statement find the VOICED words that carry it, anywhere in VOICED, and choose one kind:
- "same": a listener learns the same fact
- "number": a number, dose, date, day, time or amount is different or was left out
- "opposite": yes became no, stopped became started, "not" was lost or added
- "condition": an if, until, before, after or unless was lost, or changed what must happen first
- "thing": a different medicine, illness, allergy, person, place, job, object or part of the day was named. Another word for the same thing is "same"
- "missing": the statement was not voiced at all
Reply with JSON only: {"lines":[{"signed_line":"s1","signed":"exact words copied from that line","voiced_lines":["v1"],"voiced":"exact words copied from VOICED, or empty","kind":"same","signed_key":"the few signed words that matter","voiced_key":"the matching voiced words, or empty"}]}`;

export const VERIFY = `A Deaf person signed something and an interpreter voiced it in English. For each numbered item, imagine a listener who heard only VOICED.
First write in a few words what that listener now believes about the point in SIGNED. Then answer:
- "same" if the listener learned that fact, even from very different words or from a longer sentence
- "differs" if the listener believes something false about it, or never heard it. A wrong name, medicine, food, person, place or time of day makes it false
Two negatives in different words agree: "isn't a problem" and "does not have a problem" are the same. "Speak with my wife before I agree" and "not until I have talked with my wife" are the same.
Reply with JSON only: {"items":[{"n":1,"listener_believes":"...","answer":"same"}]}`;

/** The same two readings for the other way: speech into signing. Here SPOKEN is the source, and SIGNED is our reading of the interpreter. */
export const ALIGN_ASL = `You line up two English texts from one interpreted conversation. SPOKEN is what a hearing person said aloud. SIGNED is a rough English reading of what an interpreter signed in ASL for a Deaf person. Both are lists of numbered lines.
ASL has its own grammar. Interpreters change the order, merge or split sentences, name the topic first, use plainer words, and drop greetings, headings and filler. None of these are differences. Signing comes a few seconds after the speech.
Split each SPOKEN line into its separate statements. For each statement find the SIGNED words that carry it, anywhere in SIGNED, and choose one kind:
- "same": a viewer learns the same fact
- "number": a number, date, day, time, price or amount is different or was left out
- "opposite": yes became no, "not" was lost or added
- "condition": an if, until, before, after or unless was lost, or changed what must happen first
- "thing": a different person, place or thing was named. Another word for the same thing is "same"
- "missing": the statement does not appear in SIGNED at all
Reply with JSON only: {"lines":[{"spoken_line":"s1","spoken":"exact words copied from that line","signed_lines":["v1"],"signed":"exact words copied from SIGNED, or empty","kind":"same","spoken_key":"the few spoken words that matter","signed_key":"the matching signed words, or empty"}]}`;

export const VERIFY_ASL = `A hearing person said something and an interpreter signed it in ASL. SIGNED is a rough English reading of that signing. For each numbered item, imagine a Deaf viewer who saw only SIGNED.
Compare the action the viewer would take. Check the original and new date separately, the unit and who each quantity covers, frequency, and the exact boundary of a deadline or condition. Consider both branches of an if or unless, including any exception. Equivalent conversions and paraphrases are fine. A reversed direction, changed threshold or missing restriction matters even with identical numbers.
First write in a few words what that viewer now believes about the point in SPOKEN. Then answer:
- "same" if the viewer learned that fact, even from very different words, another order or a longer sentence
- "differs" if the viewer believes something false about it, or never saw it
SIGNED often holds other statements too. Judge only the point in SPOKEN: anything extra in SIGNED is not a difference.
Two negatives in different words agree: "isn't a problem" and "does not have a problem" are the same. "Only with a permit" and "you need a permit first" are the same.
Reply with JSON only: {"items":[{"n":1,"viewer_believes":"...","answer":"same"}]}`;

const WAYS: Record<Way, { from: "signed" | "spoken"; to: "voiced" | "signed"; align: string; verify: string; nothing: string }> = {
  "to-voice": { from: "signed", to: "voiced", align: ALIGN, verify: VERIFY, nothing: "(nothing was voiced)" },
  "to-asl": { from: "spoken", to: "signed", align: ALIGN_ASL, verify: VERIFY_ASL, nothing: "(nothing was signed)" },
};

/** Words that make a statement depend on something, and every common way to keep that when voicing it. */
const DEPENDS = /\b(if|until|unless|as long as|except)\b/i;
const KEEPS = /\b(if|until|till|unless|as long as|except|once|before|after|when|first|then|only|provided|depends?|without|whether|as soon as|by the time)\b/i;

/** "Even if" and "whether or not" hold the word "if" and drop the condition. */
const keeps = (voiced: string) => KEEPS.test(voiced.replace(/\b(even if|whether or not|regardless|no matter)\b/gi, ""));
const COMMON = /^(have|that|this|with|will|from|they|your|when|been|would|about|there)$/;
const content = (text: string) => new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !COMMON.test(w)));
/** The voiced sentence that says nearly the same thing with another number: "fifteen milligrams" and "fifty milligrams". */
const nearby = (signed: string, voiced: Seg[]) => {
  const [mine, words] = [facts(signed), content(signed)];
  if (!mine.length) return;
  return voiced.find((v) => {
    const theirs = facts(v.text);
    return theirs.length > 0 && mine.some((f) => !theirs.includes(f)) && [...content(v.text)].filter((w) => words.has(w)).length > 1;
  });
};
/** ASL points at people, so "he" and "she" are the interpreter's guess and never a different person. */
const nobody = (text: string) => text.toLowerCase().replace(/\b(he|she|they|him|them|his|her|hers|their)\b/g, "they").replace(/[^a-z0-9]+/g, " ").trim();
/** Relatives are plain facts. "Partner" and "parents" fit more than one of them, so they are left out. */
const KIN = [/\bwife\b/i, /\bhusband\b/i, /\b(mother|mom|mum|mommy)\b/i, /\b(father|dad|daddy)\b/i, /\bsister\b/i, /\bbrother\b/i, /\bdaughter\b/i, /\bson\b/i];
const otherRelative = (a: string, b: string) => {
  const [x, y] = [a, b].map((t) => KIN.filter((k) => k.test(t)));
  return x!.length > 0 && y!.length > 0 && !x!.some((k) => y!.includes(k));
};
/** "After" and "before" often only tell the time, so a reader decides whether losing one matters. */
const ORDER = /\b(after|before)\b/i;

/** The few words to look at: the condition, or the number that differs when the model marked too much or nothing. */
function point(l: Line, side: "signed" | "voiced"): string {
  const key = side === "signed" ? l.signedKey : l.voicedKey;
  const text = l[side];
  if (l.kind === "condition" && DEPENDS.test(l.signed)) return side === "signed" ? text.slice(text.search(DEPENDS)).replace(/[.!?]+$/, "") : "";
  if (!text || l.kind !== "number") return key;
  const other = facts(side === "signed" ? l.voiced : l.signed);
  const wanted = facts(text).filter((f) => !other.includes(f));
  if (!wanted.length) return key;
  const highlighted = facts(key);
  if (key.split(" ").length < 4 && highlighted.length && highlighted.every((f) => wanted.includes(f))) return key;
  // A highlight must preserve the original whitespace and the entire number.
  const words = [...text.matchAll(/\S+/g)];
  for (let size = 1; size <= Math.min(words.length, 10); size++) {
    for (let i = 0; i + size <= words.length; i++) {
      const last = words[i + size - 1]!;
      const run = text.slice(words[i]!.index, last.index + last[0].length);
      const found = facts(run);
      if (found.length === 1 && wanted.includes(found[0]!)) return run.replace(/[.,!?]+$/, "");
    }
  }
  return key;
}

/** Marks a signed statement the first reading left out of its answer. */
const SKIPPED = "skipped";

const json = (text: string): any => {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("no JSON in the reply");
  return JSON.parse(match[0]);
};

/** Keep a highlight only if it is really there: the screen must never show words nobody said. */
const inside = (text: string, key: unknown) => {
  const at = typeof key === "string" && key.trim() ? text.toLowerCase().indexOf(key.trim().toLowerCase()) : -1;
  return at < 0 ? "" : text.slice(at, at + (key as string).trim().length);
};

/** A long conversation is read in groups, because one reply cannot hold it all. */
const groups = <T>(all: T[], size = 12): T[][] => Array.from({ length: Math.ceil(all.length / size) }, (_, i) => all.slice(i * size, (i + 1) * size));

/** One item per sentence. The model tends to judge two sentences in one line as a single statement. */
const sentences = (segs: Seg[]) => segs.flatMap((s) => s.text.split(/(?<=[.!?])\s+/).filter(Boolean).map((text) => ({ ...s, text })));

function read(reply: string, signed: Seg[], voiced: Seg[], from = "signed", to = "voiced"): Line[] {
  const raw = json(reply).lines;
  if (!Array.isArray(raw)) throw new Error("no lines in the reply");
  const lines: (Line & { at: number })[] = [];
  const seen = new Set<number>();
  for (const r of raw) {
    const at = Number(String(r?.[`${from}_line`]).replace(/\D/g, "")) - 1;
    const source = signed[at];
    const quote = source && inside(source.text, r[from]);
    if (!source || !quote) continue;
    seen.add(at);
    const found = (Array.isArray(r[`${to}_lines`]) ? r[`${to}_lines`] : [])
      .map((v: unknown) => voiced[Number(String(v).replace(/\D/g, "")) - 1])
      .filter(Boolean) as Seg[];
    const all = found.map((v) => v.text).join(" ");
    const said = inside(all, r[to]) || all;
    const kind: Kind = !said ? "missing" : KINDS.includes(r.kind) ? r.kind : "same";
    lines.push({
      at,
      id: `l${lines.length + 1}`,
      signedId: source.id,
      signed: quote,
      voicedIds: found.map((v) => v.id),
      voiced: said,
      kind,
      signedKey: inside(quote, r[`${from}_key`]),
      voicedKey: inside(said, r[`${to}_key`]),
    });
  }
  // A sentence the model skipped is still shown, and is judged by the second reading.
  signed.forEach((s, i) => {
    if (!seen.has(i)) lines.push({ at: i, id: SKIPPED, signedId: s.id, signed: s.text, voicedIds: [], voiced: "", kind: "missing", signedKey: "", voicedKey: "" });
  });
  return lines.sort((a, b) => a.at - b.at).map(({ at: _, ...l }) => l);
}

// Matching digits do not establish matching meaning. These cues request a second
// reading, never an alert by themselves. Keep ordinary unambiguous amounts cheap.
const scope = /\b(each|per|apiece|every|altogether|total|combined|at least|at most|more than|less than|over|under|by|before|after|from|between|through|noon|midnight|midday|instead|only)\b/i;
const exclusion = /\b(exclude[ds]?|excluding|omit(?:ted)?|leave .{1,60} out|except|prohibit(?:ed)?|forbid(?:den)?)\b/i;
const measure = /\b(weekdays?|weekends?|hours?|minutes?|seconds?|lit(?:er|re)s?|millilit(?:er|re)s?|ml|milligrams?|grams?|kg|mg|pounds?|ounces?|cents?|dollars?|percent|half|quarter|past)\b|[$%]/i;
const unitEquivalents = [
  [/\bminutes?\b/i, /\bhours?\b/i],
  [/\b(millilit(?:er|re)s?|ml)\b/i, /\blit(?:er|re)s?\b/i],
  [/\b(milligrams?|mg)\b/i, /\bgrams?\b/i],
  [/\bgrams?\b/i, /\b(kilograms?|kg)\b/i],
  [/\bcents?\b/i, /\bdollars?\b|\$/i],
  [/\b(\d{1,2}|five|ten|fifteen|twenty|twenty[- ]five|quarter|half)(?: minutes?)? (past|to|after) (\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i, /\b\d{1,2}:\d\d\b/],
] as const;
const calendarEquivalents = [
  [/\bmonday\b.{0,20}\bfriday\b/i, /\bweekdays?\b/i],
  [/\bsaturday\b.{0,20}\bsunday\b/i, /\bweekends?\b/i],
] as const;
function possibleConversion(a: string, b: string) {
  // A clock or unit conversion cannot explain a missing calendar fact.
  const target = facts(b);
  const calendar = facts(a).filter(f => /^[a-z]/.test(f) && !target.includes(f));
  // Relative dates, implicit pairs and regrouped quantities can express the
  // same instruction without repeating each number. Ask the verifier.
  if (calendar.length && /\b(day|night|morning|evening) (before|after|following|prior)\b/i.test(b)) return true;
  if (!calendar.length) {
    const source = facts(a);
    if (source.includes("2") && /\b(neither|both|pair)\b/i.test(b)) return true;
    const [x, y] = source.map(Number);
    if (source.length === 2 && x && y && target.includes(String(x * y)) &&
        (target.includes(String(x)) || target.includes(String(y))) && /\b(each|every|per|apiece)\b/i.test(a)) return true;
  }
  const pairs = calendar.length ? calendarEquivalents : unitEquivalents;
  return pairs.some(([x, y]) =>
    (x.test(a) && y.test(b) && !x.test(b)) || (y.test(a) && x.test(b) && !y.test(b)));
}

// ASR joins breaths with "and" where a sign reading may end a sentence.
// Do not confuse that punctuation change with a different condition.
function sameClauseSequence(a: string, b: string) {
  const normalize = (s: string) => s.toLowerCase().replace(/\s+and\s+|\.\s+/g, " ").replace(/\.$/, "").trim();
  return normalize(a) === normalize(b);
}

// Bare "by eight" can describe a quantity. Require the same explicit clock
// reference on both sides before overriding a reader about a deadline.
const deadline = /\b(by|after)\s+((?:\d{1,2}(?::\d\d)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(?:[ap]\.?m\b|o['’]clock\b|on (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b))/i;

// With a single shared threshold, including the boundary changes who qualifies.
// Restrict the check to explicit, unnegated comparisons on the same side of it.
function boundaryChanged(a: string, b: string) {
  const n = facts(a), m = facts(b);
  if (NOT.test(a) || NOT.test(b) || n.join() !== m.join()) return false;
  const xTime = a.toLowerCase().match(deadline), yTime = b.toLowerCase().match(deadline);
  if (xTime && yTime && xTime[1] !== yTime[1] && xTime[2] === yTime[2] &&
      n.length === facts(xTime[2]!).length) return true;
  if (n.length !== 1 || !Number.isFinite(Number(n[0]))) return false;
  // "Over" may belong to a verb ("hand over") or refer to a location.
  const threshold = (text: string, direction: RegExp) => {
    const amount = text.match(direction)?.[1];
    return !!amount && facts(amount)[0] === n[0];
  };
  const lower = /\b(less|fewer) than\b/i;
  const upper = /\b(more|greater) than\b/i;
  const includesLow = /\b(at most|or less|or fewer)\b/i;
  const includesHigh = /\b(at least|or more|or greater)\b/i;
  const differs = (x: string, y: string) =>
    (includesLow.test(y) && !includesLow.test(x) && (lower.test(x) || threshold(x, /\bunder\s+\$?([\w.]+)/i))) ||
    (includesHigh.test(y) && !includesHigh.test(x) && (upper.test(x) || threshold(x, /\bover\s+\$?([\w.]+)/i)));
  return differs(a, b) || differs(b, a);
}

function needsContext(a: string, b: string): Kind | undefined {
  if (a.toLowerCase() === b.toLowerCase()) return;
  if (conditional(a)) return "condition";
  if (exclusion.test(a) || exclusion.test(b)) return "opposite";
  const source = facts(a);
  if (!source.length) return;
  const target = facts(b);
  if (scope.test(a) || scope.test(b) || (source.length > 1 && source.join() !== target.join()) ||
      a.match(measure)?.[0].toLowerCase() !== b.match(measure)?.[0].toLowerCase()) return "number";
}

/**
 * Compare both sides by meaning.
 * 1. A language model lines the statements up and names what differs.
 * 2. Plain code settles numeric mismatches and sends possible conversions for verification.
 *    When the numbers agree but the model still sees a difference ("9 am", "9 pm"), the second reading decides.
 *    A different relative ("wife", "mother") needs no second reading either.
 *    It also raises a statement that depends on something when no word in its voicing keeps that.
 * 3. A second reading checks ambiguous cases as a listener, including matches with sensitive units or conditions.
 *    A statement the first reading found nowhere in the voicing stays raised: there are no words to read again.
 */
async function run(signed: Seg[], voiced: Seg[], chat: Chat, way: Way): Promise<Compared> {
  const { from, to, align: ALIGNING, verify: VERIFYING, nothing } = WAYS[way];
  const [FROM, TO] = [from.toUpperCase(), to.toUpperCase()];
  if (!signed.length) return { ok: true, lines: [] };
  const said = sentences(signed);
  const list = (p: string, segs: Seg[]) => segs.map((s, i) => `${p}${i + 1}: ${s.text}`).join("\n") || nothing;
  const everything = voiced.map((v) => v.text).join(" ");
  const ask = async <T>(system: string, user: string, parse: (reply: string) => T): Promise<T> => {
    const first = await chat(system, user);
    try {
      return parse(first);
    } catch {
      return parse(await chat(system, `${user}\n\nReply with the JSON only.`));
    }
  };
  try {
    const align = (part: Seg[]) => ask(ALIGNING, `${FROM}\n${list("s", part)}\n\n${TO}\n${list("v", voiced)}`, (r) => read(r, part, voiced, from, to));
    let lines: (Line & { settled?: boolean; unsure?: boolean; context?: boolean })[] = (await Promise.all(groups(said).map(align))).flat();
    lines = lines.map((l) => {
      const near = l.kind === "missing" && !l.voiced ? nearby(l.signed, voiced) : undefined;
      if (near && l.id !== SKIPPED) return { ...l, kind: "number" as const, voicedIds: [near.id], voiced: near.text, near: true, settled: true };
      if (way === "to-asl" && l.voiced) {
        // A missing number is checked across the whole signing, allowing for interpreter lag.
        const has = (text: string) => facts(l.signed).every((f) => facts(text).includes(f));
        // Unit conversions can have different digits. Only defer the mismatch
        // when there are concrete cues for two different ways to express it.
        if (!has(everything)) {
          const conversion = possibleConversion(l.signed, l.voiced);
          return { ...l, kind: "number" as const, settled: !conversion, unsure: conversion };
        }
        if (sameClauseSequence(l.signed, l.voiced)) return { ...l, kind: "same" as const };
        if (boundaryChanged(l.signed, l.voiced)) return { ...l, kind: "number" as const, settled: true };
        const context = needsContext(l.signed, l.voiced);
        if (context) return { ...l, kind: context, unsure: true, context: true };
        if (l.kind === "number" && has(l.voiced) && !otherPart(l.signed, l.voiced)) return { ...l, kind: "same" as const };
        if (l.kind === "number") return { ...l, unsure: true };
        // ASL can show a condition on the face, with no word for "if". So a missing word proves nothing here.
        if (l.kind === "condition" && (keeps(l.voiced) || !conditional(l.signed))) return { ...l, kind: "same" as const };
        // "Missing", with the words that carry it quoted next to it: one signed sentence often holds two spoken ones.
        if (l.kind === "missing" && has(l.voiced) && NOT.test(l.signed) === NOT.test(l.voiced) && (!conditional(l.signed) || keeps(l.voiced)) && [...content(l.signed)].some((w) => content(l.voiced).has(w))) return { ...l, kind: "same" as const };
        if (l.kind === "same") return otherPart(l.signed, l.voiced) ? { ...l, kind: "number" as const, unsure: true } : l;
        if (l.kind === "condition") return l;
        // "Expected" and "possible" are not opposites. Where there is a "not", the second reading decides.
        if (l.kind === "opposite" && !NOT.test(l.signed) && !NOT.test(l.voiced)) return { ...l, kind: conditional(l.signed) && !keeps(l.voiced) ? ("condition" as const) : ("same" as const) };
      }
      if (l.kind === "thing" && nobody(l.signed) === nobody(l.voiced)) return { ...l, kind: "same" as const };
      if (l.kind === "thing" && otherRelative(l.signed, l.voiced)) return { ...l, settled: true };
      // All its numbers were voiced. Only a reader can tell whether they were swapped, or whether the unit changed.
      if (l.kind === "number" && l.voiced && facts(l.signed).every((f) => facts(l.voiced).includes(f))) return { ...l, unsure: true };
      if (l.voiced && l.kind !== "opposite" && l.kind !== "thing" && DEPENDS.test(l.signed) && !keeps(l.voiced)) return { ...l, kind: "condition" as const, settled: true };
      if (l.voiced && l.kind === "same" && ORDER.test(l.signed) && !keeps(l.voiced)) return { ...l, kind: "condition" as const };
      const mine = facts(l.signed);
      if (l.kind === "same" && mine.length && l.voiced && mine.some((f) => !facts(everything).includes(f))) return { ...l, kind: "number" as const };
      return l;
    });
    const doubt = lines.filter((l) => !l.settled && (l.unsure || l.kind === "opposite" || l.kind === "condition" || l.kind === "thing" || (l.kind === "missing" && (l.voiced || l.id === SKIPPED || way === "to-asl"))));
    await Promise.all(groups(doubt).map(async (part) => {
      const items = part.map((l, i) => `${i + 1}. ${FROM}: ${l.signed}\n   ${TO}: ${l.voiced || everything || "(nothing)"}`).join("\n");
      // The model may answer an item in several parts, or skip one. Only a clear "same" takes a line down.
      const answers = await ask(VERIFYING, items, (r) => {
        const list = json(r).items;
        if (!Array.isArray(list)) throw new Error("the second reading was incomplete");
        return list as { n: number; answer: string }[];
      });
      part.forEach((l, i) => {
        const own = answers.filter((a) => a.n === i + 1);
        if (l.context && !own.some(a => a.answer === "differs")) l.kind = "same";
        if (own.length && own.every((a) => a.answer === "same")) l.kind = "same";
      });
    }));
    return { ok: true, lines: lines.map(({ settled: _, unsure: __, context: ___, ...l }, i) => ({ ...l, id: `l${i + 1}`, signedKey: point(l, "signed"), voicedKey: point(l, "voiced") })) };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "unknown" };
  }
}

/** Speech-to-text cuts where the speaker breathes. Judge whole sentences, or half of one looks like something left out. */
export function joined(segs: Seg[]): Seg[] {
  const out: Seg[] = [];
  for (const s of segs) {
    const last = out.at(-1);
    if (last && !/[.!?]$/.test(last.text) && last.text.length < 240) out[out.length - 1] = { ...last, end: s.end, text: `${last.text} ${s.text}` };
    else out.push({ ...s });
  }
  return out;
}

/** Morning and afternoon are as good as a number. A side that names neither is not wrong. */
const dayPart = (text: string) => (/\b(morning|a\.?m\b)/i.test(text) ? "am" : /\b(afternoon|evening|tonight|night|p\.?m\b)/i.test(text) ? "pm" : "");
const otherPart = (a: string, b: string) => !!dayPart(a) && !!dayPart(b) && dayPart(a) !== dayPart(b);
/** "See if it works" asks a question. It sets no condition. */
const conditional = (text: string) => DEPENDS.test(text.replace(/\b(see|know|determine|decide|check|find out|ask|tell|wonder|sure|remember|learn) if\b/gi, ""));
const NOT = /\b(not|never|no|none|nobody|nothing|without|cannot|\w+n't)\b/i;
/** A fact a Deaf person would act on: a number, day or month, a "not", or a condition. */
export const weighty = (text: string) => facts(text).length > 0 || NOT.test(text) || conditional(text);

/** Compare a conversation the way the interpreter worked. Lines always hold the signing in `signed` and the speech in `voiced`. */
export async function compare(signed: Seg[], voiced: Seg[], chat: Chat, way: Way = "to-voice"): Promise<Compared> {
  if (way === "to-voice") return run(signed, voiced, chat, way);
  const r = await run(joined(voiced), signed, chat, way);
  if (!r.ok) return r;
  return {
    ok: true,
    lines: r.lines.map((l): Line => {
      const turned = { ...l, signed: l.voiced, voiced: l.signed, signedKey: l.voicedKey, voicedKey: l.signedKey, signedId: l.voicedIds[0] ?? "", signedIds: l.voicedIds, voicedIds: [l.signedId] };
      // Interpreters may rename, merge and drop. Only what someone would act on is worth a second look.
      if (l.kind === "same" || l.kind === "opposite" || (l.kind !== "thing" && weighty(l.signed))) return turned;
      return { ...turned, kind: "same", quiet: true };
    }),
  };
}
