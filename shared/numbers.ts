const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const ORDINALS = "zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth".split(" ");
const TENTHS = "twentieth thirtieth fortieth fiftieth sixtieth seventieth eightieth ninetieth".split(" ");
const DAYS = "monday tuesday wednesday thursday friday saturday sunday".split(" ");
const MONTHS = "january february march april may june july august september october november december".split(" ");

/** "One" is only a number in front of something that is counted: "the bad one" and "no one" are not. */
const COUNTED = /^(day|week|month|year|hour|minute|time|dollar|cent|percent|milligram|gram|pill|tablet|dose|shot|drop|person|child|kid|man|woman|mile|hundred|thousand|o)s?$/;

const small = (w: string): number | undefined => {
  const one = ONES.indexOf(w);
  if (one >= 0) return one;
  const ord = ORDINALS.indexOf(w);
  if (ord >= 0) return ord;
  const ten = Math.max(TENS.indexOf(w), TENTHS.indexOf(w));
  return ten >= 0 ? (ten + 2) * 10 : undefined;
};

const DIGITS = ["zero|oh", ...ONES.slice(1, 10)];
const DIGIT = `(?:${DIGITS.join("|")}|\\d)`;
/** "Eight hundred, six two one, three three six two" and "800-621-3362" are the same phone number. */
const phones = (text: string) =>
  text
    .replace(/\b\(?(\d{3})\)?[-. ]+(\d{3})[-. ]+(\d{4})\b/g, "$1$2$3")
    .replace(/\b(\d{3})[-.](\d{4})\b/g, "$1$2")
    .replace(new RegExp(`\\b(?:(eight|nine) hundred[, ]+)?(${DIGIT}(?:[-, ]+${DIGIT}){6,})\\b`, "g"), (_, free: string | undefined, rest: string) =>
      (free ? `${ONES.indexOf(free)}00` : "") + rest.split(/[-, ]+/).map((w) => (/\d/.test(w) ? w : DIGITS.findIndex((d) => d.split("|").includes(w)))).join(""));

const HOURS = [...ONES.slice(1, 13), ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
/** "Six thirty" is a clock time: said in words, it would be two numbers. */
const SAID_TIME = new RegExp(`\\b(${ONES.slice(1, 13).join("|")}) (fifteen|thirty|forty[- ]five)\\b(?! (?:hundred|thousand))`, "g");
/** "Quarter to two" is 1:45, "half past nine" is 9:30 and a fortnight is two weeks. */
const spoken = (text: string) =>
  text
    .replace(/\b(quarter|half) (past|after|to|of) (\w+)\b/g, (all, part: string, way: string, hour: string) => {
      const at = HOURS.indexOf(hour);
      if (at < 0) return all;
      const h = (at % 12) + 1;
      return way === "to" || way === "of" ? `${h === 1 ? 12 : h - 1}:45` : `${h}:${part === "half" ? 30 : 15}`;
    })
    .replace(SAID_TIME, (_, hour: string, minutes: string) => `${(HOURS.indexOf(hour) % 12) + 1}:${{ fifteen: 15, thirty: 30 }[minutes] ?? 45}`)
    .replace(/\b(\w+) and a half\b/g, (all, n: string) => {
      const whole = /^\d+$/.test(n) ? Number(n) : ONES.indexOf(n);
      return whole < 0 ? all : `${whole}.5`;
    })
    .replace(/\b([\w-]+) dollars? and ([a-z-]+(?: [a-z]+)?|\d+) cents?\b/g, (all, whole: string, part: string) => {
      const [d, c] = [facts(whole), facts(part)];
      return d.length === 1 && c.length === 1 ? `${d[0]}.${c[0]!.padStart(2, "0")}` : all;
    })
    .replace(/\bhalf an?\b/g, "0.5")
    .replace(/\ba fortnight\b/g, "2 weeks")
    .replace(/\b(a dozen|noon|midnight|midday)\b/g, "12");

/**
 * Every number, weekday and month in a sentence, in a form that can be compared:
 * "twelve hundred dollars", "$1,200" and "one thousand two hundred" all give "1200".
 */
export function facts(text: string): string[] {
  const words = spoken(phones(text.toLowerCase()))
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/(\d)(?:st|nd|rd|th)\b/g, "$1")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/(\d+):00\b/g, "$1")
    .replace(/[^a-z0-9.:\s]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/[.:]+$/, ""))
    .map((w) => (/^\d+:\d\d$/.test(w) ? w : w.replace(/:/g, " "))).flatMap((w) => w.split(" "))
    .filter(Boolean);
  const out: string[] = [];
  let total = 0;
  let current: number | undefined;
  const flush = () => {
    if (current !== undefined) out.push(String(total + current));
    total = 0;
    current = undefined;
  };
  words.forEach((w, i) => {
    const next = words[i + 1] ?? "";
    // A clock time is one fact. Otherwise 7:30 looks right next to any other 6 and 30.
    if (/^\d+:\d\d$/.test(w)) {
      flush();
      out.push(w);
      return;
    }
    if (/^\d+(\.\d+)?$/.test(w)) {
      flush();
      if (w === "1" && /^[a-z]/.test(next) && !COUNTED.test(next)) return;
      current = Number(w);
      return;
    }
    const n = small(w);
    if (w === "one" && current === undefined && !COUNTED.test(next)) return;
    // "Once" only counts in "once a day": "once I have read it" is a condition.
    if (w === "twice" || w === "thrice" || (w === "once" && /^(a|an|per|every|each|daily|weekly|monthly)$/.test(next))) {
      flush();
      out.push(w === "once" ? "1" : w === "twice" ? "2" : "3");
      return;
    }
    if (w === "times" && current !== undefined) return flush();
    if (w === "hundred" && current === undefined && words[i - 1] === "a") {
      current = 100;
      return;
    }
    if (n !== undefined) {
      // "twenty five" is one number, "two three" is two.
      const joins = current !== undefined && ((current === 0 && total > 0) || (current % 100 === 0 && current > 0) || (current % 10 === 0 && current % 100 >= 20 && n < 10));
      if (current !== undefined && !joins) flush();
      current = (current ?? 0) + n;
    } else if (w === "hundred" && current !== undefined) current *= 100;
    else if (w === "thousand" && current !== undefined) {
      total += current * 1000;
      current = 0;
    } else if (w === "and" && current !== undefined && current >= 100 && small(next) !== undefined) return;
    else {
      flush();
      if (DAYS.includes(w.replace(/s$/, ""))) out.push(w.replace(/s$/, ""));
      // "may" and "march" are also verbs, so they only count as months next to a date or after "in".
      else if (MONTHS.includes(w) && (!["may", "march"].includes(w) || ["in", "by", "until", "of"].includes(words[i - 1] ?? "") || small(words[i + 1] ?? "") !== undefined || /^\d/.test(words[i + 1] ?? ""))) out.push(w);
    }
  });
  flush();
  return out;
}

/** True when both sides state exactly the same numbers, days and months, in any order. */
export const sameFacts = (a: string, b: string) => facts(a).sort().join() === facts(b).sort().join();
