import { facts } from "./numbers";
import type { Chat, Compared, Kind, Line, Seg } from "./types";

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
  const differs = (s: string) => facts(s).some((f) => !other.includes(f));
  if (differs(key) && key.split(" ").length < 4) return key;
  return text.split(/\s+/).find(differs)?.replace(/[.,!?]+$/, "") ?? key;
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

function read(reply: string, signed: Seg[], voiced: Seg[]): Line[] {
  const raw = json(reply).lines;
  if (!Array.isArray(raw)) throw new Error("no lines in the reply");
  const lines: (Line & { at: number })[] = [];
  const seen = new Set<number>();
  for (const r of raw) {
    const at = Number(String(r?.signed_line).replace(/\D/g, "")) - 1;
    const from = signed[at];
    const quote = from && inside(from.text, r.signed);
    if (!from || !quote) continue;
    seen.add(at);
    const to = (Array.isArray(r.voiced_lines) ? r.voiced_lines : [])
      .map((v: unknown) => voiced[Number(String(v).replace(/\D/g, "")) - 1])
      .filter(Boolean) as Seg[];
    const all = to.map((v) => v.text).join(" ");
    const said = inside(all, r.voiced) || all;
    const kind: Kind = !said ? "missing" : KINDS.includes(r.kind) ? r.kind : "same";
    lines.push({
      at,
      id: `l${lines.length + 1}`,
      signedId: from.id,
      signed: quote,
      voicedIds: to.map((v) => v.id),
      voiced: said,
      kind,
      signedKey: inside(quote, r.signed_key),
      voicedKey: inside(said, r.voiced_key),
    });
  }
  // A sentence the model skipped is still shown, and is judged by the second reading.
  signed.forEach((s, i) => {
    if (!seen.has(i)) lines.push({ at: i, id: SKIPPED, signedId: s.id, signed: s.text, voicedIds: [], voiced: "", kind: "missing", signedKey: "", voicedKey: "" });
  });
  return lines.sort((a, b) => a.at - b.at).map(({ at: _, ...l }) => l);
}

/**
 * Compare both sides by meaning.
 * 1. A language model lines the statements up and names what differs.
 * 2. Plain code settles numbers: a signed number found nowhere in the voicing is always raised.
 *    When the numbers agree but the model still sees a difference ("9 am", "9 pm"), the second reading decides.
 *    A different relative ("wife", "mother") needs no second reading either.
 *    It also raises a statement that depends on something when no word in its voicing keeps that.
 * 3. The model reads every reworded line a second time, as a listener. Only lines both readings raise stay.
 *    A statement the first reading found nowhere in the voicing stays raised: there are no words to read again.
 */
export async function compare(signed: Seg[], voiced: Seg[], chat: Chat): Promise<Compared> {
  if (!signed.length) return { ok: true, lines: [] };
  const said = sentences(signed);
  const list = (p: string, segs: Seg[]) => segs.map((s, i) => `${p}${i + 1}: ${s.text}`).join("\n") || "(nothing was voiced)";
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
    const align = (part: Seg[]) => ask(ALIGN, `SIGNED\n${list("s", part)}\n\nVOICED\n${list("v", voiced)}`, (r) => read(r, part, voiced));
    let lines: (Line & { settled?: boolean; unsure?: boolean })[] = (await Promise.all(groups(said).map(align))).flat();
    lines = lines.map((l) => {
      const near = l.kind === "missing" && !l.voiced ? nearby(l.signed, voiced) : undefined;
      if (near && l.id !== SKIPPED) return { ...l, kind: "number" as const, voicedIds: [near.id], voiced: near.text, near: true, settled: true };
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
    const doubt = lines.filter((l) => !l.settled && (l.unsure || l.kind === "opposite" || l.kind === "condition" || l.kind === "thing" || (l.kind === "missing" && (l.voiced || l.id === SKIPPED))));
    await Promise.all(groups(doubt).map(async (part) => {
      const items = part.map((l, i) => `${i + 1}. SIGNED: ${l.signed}\n   VOICED: ${l.voiced || everything || "(nothing)"}`).join("\n");
      // The model may answer an item in several parts, or skip one. Only a clear "same" takes a line down.
      const answers = await ask(VERIFY, items, (r) => {
        const list = json(r).items;
        if (!Array.isArray(list)) throw new Error("the second reading was incomplete");
        return list as { n: number; answer: string }[];
      });
      part.forEach((l, i) => {
        const own = answers.filter((a) => a.n === i + 1);
        if (own.length && own.every((a) => a.answer === "same")) l.kind = "same";
      });
    }));
    return { ok: true, lines: lines.map(({ settled: _, unsure: __, ...l }, i) => ({ ...l, id: `l${i + 1}`, signedKey: point(l, "signed"), voicedKey: point(l, "voiced") })) };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "unknown" };
  }
}
