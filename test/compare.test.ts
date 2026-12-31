import { describe, expect, it } from "vitest";
import { compare, joined, weighty } from "../shared/compare";
import { facts, sameFacts } from "../shared/numbers";
import type { Seg } from "../shared/types";

const segs = (p: string, ...t: string[]): Seg[] => t.map((text, i) => ({ id: `${p}${i}`, start: i * 3, end: i * 3 + 2, text }));
const line = (o: object) => ({ signed_line: "s1", voiced_lines: ["v1"], kind: "same", signed_key: "", voiced_key: "", ...o });
/** Stands in for the model: first reply lines things up, second is the listener's reading. */
const model = (lines: object[], answers: string[] = []) => {
  const replies = [JSON.stringify({ lines }), JSON.stringify({ items: answers.map((answer, i) => ({ n: i + 1, answer })) })];
  return async () => replies.shift()!;
};

describe("facts", () => {
  it.each([
    ["I take fifteen milligrams", ["15"]],
    ["Take 15mg", ["15"]],
    ["one thousand two hundred dollars", ["1200"]],
    ["twelve hundred dollars", ["1200"]],
    ["$1,200", ["1200"]],
    ["twenty five people", ["25"]],
    ["one hundred and five", ["105"]],
    ["two, three", ["2", "3"]],
    ["at 9:00 in the evening", ["9"]],
    ["by January 5th", ["january", "5"]],
    ["on January fifth", ["january", "5"]],
    ["Friday's meeting", ["friday"]],
    ["you may march on", []],
    ["I will move out in March", ["march"]],
    ["2.5 mg", ["2.5"]],
    ["Please book the same one", []],
    ["No one came", []],
    ["one day", ["1"]],
    ["twenty one", ["21"]],
    ["15ml of syrup", ["15"]],
    ["quarter to two", ["1:45"]],
    ["from quarter past ten", ["10:15"]],
    ["at 10:15.", ["10:15"]],
    ["at six thirty", ["6:30"]],
    ["two dollars and fifty cents", ["2.5"]],
    ["$2.50 a trip", ["2.5"]],
    ["June thirtieth", ["june", "30"]],
    ["May twenty-third at noon", ["may", "23", "12"]],
    ["half past nine", ["9:30"]],
    ["a fortnight earlier", ["2"]],
    ["calling eight hundred six two one three three six two", ["8006213362"]],
    ["call 800-621-3362 or (212) 555-0142", ["8006213362", "2125550142"]],
    ["five five five, oh one four two", ["5550142"]],
    ["5-7 days", ["5", "7"]],
    ["half of the rent", []],
    ["half a tablet twice a day", ["0.5", "2"]],
    ["one and a half pills", ["1.5"]],
    ["2 and a half years", ["2.5"]],
    ["for a month and a half", []],
    ["at 9:00am", ["9"]],
    ["a hundred and fifty", ["150"]],
    ["100 people", ["100"]],
    ["twice a day", ["2"]],
    ["two times a day", ["2"]],
    ["once a day", ["1"]],
    ["once I have read it", []],
    ["1 sister", []],
    ["one sister", []],
  ])("%s", (text, want) => expect(facts(text)).toEqual(want));
  it("ignores order", () => expect(sameFacts("Friday, not Monday", "not Monday but Friday")).toBe(true));
});

describe("compare", () => {
  it.each([
    ["Take 15ml.", "Take 50ml."],
    ["I take it twice a day.", "I take it once a day."],
    ["It costs a hundred and fifty.", "It costs fifty."],
  ])("raises %s voiced as %s", async (s, v) => {
    const r = await compare(segs("s", s), segs("v", v), model([line({ signed: s, voiced: v, kind: "number" })], ["same"]));
    expect(r.ok && r.lines[0]!.kind).toBe("number");
  });
  it.each([["Meet at 9 am.", "Meet at 9 pm."], ["It hurt for 5 days.", "It hurt for 5 weeks."]])("lets the second reading judge %s and %s", async (s, v) => {
    const r = await compare(segs("s", s), segs("v", v), model([line({ signed: s, voiced: v, kind: "number" })], ["differs"]));
    expect(r.ok && r.lines[0]!.kind).toBe("number");
  });
  it.each(["I can take the job even if I have to move.", "I can take the job whether or not it means moving."])("sees that %s drops the condition", async (v) => {
    const s = "I can take the job unless it means moving.";
    const r = await compare(segs("s", s), segs("v", v), model([line({ signed: s, voiced: v })]));
    expect(r.ok && r.lines[0]!.kind).toBe("condition");
  });
  it("keeps the model's words to look at when the numbers agree", async () => {
    const r = await compare(segs("s", "Meet at 9 am."), segs("v", "Meet at 9 pm."), model([line({ signed: "Meet at 9 am.", voiced: "Meet at 9 pm.", kind: "number", signed_key: "9 am", voiced_key: "9 pm" })], ["differs"]));
    expect(r.ok && [r.lines[0]!.signedKey, r.lines[0]!.voicedKey]).toEqual(["9 am", "9 pm"]);
  });
  it("reads a long conversation in groups and keeps its order", async () => {
    const all = Array.from({ length: 30 }, (_, i) => `Fact ${i + 100} is true.`);
    let calls = 0;
    const r = await compare(segs("s", ...all), segs("v", ...all), async (_, user) => {
      calls++;
      const signed = user.split("VOICED")[0]!.match(/Fact \d+ is true\./g)!;
      return JSON.stringify({ lines: signed.map((text, i) => line({ signed_line: `s${i + 1}`, signed: text, voiced_lines: [`v${all.indexOf(text) + 1}`], voiced: text })) });
    });
    expect(calls).toBe(3);
    expect(r.ok && r.lines.map((l) => l.voiced)).toEqual(all);
  });
  it("shows the other number instead of saying nothing was voiced", async () => {
    const r = await compare(segs("s", "I take fifteen milligrams"), segs("v", "I am allergic to peanuts.", "Every morning I take fifty milligrams."), model([line({ signed: "I take fifteen milligrams", voiced_lines: [], voiced: "", kind: "missing" })]));
    expect(r.ok && [r.lines[0]!.kind, r.lines[0]!.signedKey, r.lines[0]!.voicedKey]).toEqual(["number", "fifteen", "fifty"]);
  });
  it("marks a near number, so live mode waits for a second dose that is still being voiced", async () => {
    const r = await compare(segs("s", "I take fifteen milligrams in the morning. I take twenty milligrams in the evening."), segs("v", "In the morning I take fifteen milligrams."), model([
      line({ signed: "I take fifteen milligrams in the morning.", voiced: "In the morning I take fifteen milligrams." }),
      line({ signed_line: "s2", signed: "I take twenty milligrams in the evening.", voiced_lines: [], voiced: "", kind: "missing" }),
    ]));
    expect(r.ok && r.lines.map((l) => [l.kind, !!l.near])).toEqual([["same", false], ["number", true]]);
  });
  it("keeps a different relative raised whatever the second reading says, and lets the same one pass", async () => {
    const run = (a: string, b: string) => compare(segs("s", a), segs("v", b), model([line({ signed: a, voiced: b, kind: "thing" })], ["same"]));
    const [wrong, mom, inLaw] = [await run("My wife will drive me home.", "My mother will take me home."), await run("My mother will call.", "My mom will call."), await run("My mother-in-law has the keys.", "My wife's mother has the keys.")];
    expect([wrong, mom, inLaw].map((r) => r.ok && r.lines[0]!.kind)).toEqual(["thing", "same", "same"]);
  });

  it("never raises he for she", async () => {
    const r = await compare(segs("s", "She needs an interpreter."), segs("v", "He needs an interpreter."), model([line({ signed: "She needs an interpreter.", voiced: "He needs an interpreter.", kind: "thing" })], ["differs"]));
    expect(r.ok && r.lines[0]!.kind).toBe("same");
  });
  it("keeps the half of a line the model did not mention", async () => {
    const r = await compare(segs("s", "I take 15 milligrams. I am allergic to penicillin."), segs("v", "I take 15 milligrams."), model([line({ signed: "I take 15 milligrams.", voiced: "I take 15 milligrams." })], ["differs"]));
    expect(r.ok && r.lines.map((l) => [l.signed, l.kind])).toEqual([["I take 15 milligrams.", "same"], ["I am allergic to penicillin.", "missing"]]);
  });
  it("never raises a number that is the same on both sides", async () => {
    const r = await compare(segs("s", "She was forty."), segs("v", "She was 40."), model([line({ signed: "She was forty.", voiced: "She was 40.", kind: "number" })], ["same"]));
    expect(r.ok && r.lines[0]!.kind).toBe("same");
  });
  it("points at the number and the condition when the model does not", async () => {
    const r = await compare(segs("s", "I take 15 milligrams.", "I will sign if I can read it."), segs("v", "I take fifty milligrams.", "I will sign."), model([
      line({ signed: "I take 15 milligrams.", voiced: "I take fifty milligrams.", kind: "number" }),
      line({ signed_line: "s2", signed: "I will sign if I can read it.", voiced_lines: ["v2"], voiced: "I will sign." }),
    ]));
    expect(r.ok && r.lines.map((l) => [l.signedKey, l.voicedKey])).toEqual([["15", "fifty"], ["if I can read it", ""]]);
  });
  it("raises a changed number even when the model calls it the same", async () => {
    const r = await compare(segs("s", "I take fifteen milligrams."), segs("v", "I take fifty milligrams."), model([line({ signed: "I take fifteen milligrams.", voiced: "I take fifty milligrams." })]));
    expect(r.ok && r.lines[0]!.kind).toBe("number");
  });
  it("drops a difference the second reading does not see", async () => {
    const r = await compare(segs("s", "He does not have a problem."), segs("v", "He isn't a problem."), model([line({ signed: "He does not have a problem.", voiced: "He isn't a problem.", kind: "opposite" })], ["same"]));
    expect(r.ok && r.lines[0]!.kind).toBe("same");
  });
  it("raises a lost condition without asking the model again", async () => {
    const signed = "I can start in May if you give me an offer in writing.";
    const r = await compare(segs("s", signed), segs("v", "I can start in May."), model([line({ signed, voiced: "I can start in May." })]));
    expect(r.ok && r.lines[0]!.kind).toBe("condition");
    const kept = await compare(segs("s", signed), segs("v", "Once I have a written offer I can start in May."), model([line({ signed, voiced: "Once I have a written offer I can start in May." })]));
    expect(kept.ok && kept.lines[0]!.kind).toBe("same");
  });
  it("shows a signed line the model forgot", async () => {
    const r = await compare(segs("s", "Hello.", "I am allergic to penicillin."), segs("v", "Hello."), model([line({ signed: "Hello.", voiced: "Hello." })], ["differs"]));
    expect(r.ok && r.lines.map((l) => [l.signed, l.kind])).toEqual([["Hello.", "same"], ["I am allergic to penicillin.", "missing"]]);
  });
  it("never highlights words nobody said", async () => {
    const r = await compare(segs("s", "I was there."), segs("v", "I was here."), model([line({ signed: "I was there.", voiced: "I was here.", signed_key: "nowhere", voiced_key: "HERE" })]));
    expect(r.ok && [r.lines[0]!.signedKey, r.lines[0]!.voicedKey]).toEqual(["", "here"]);
  });
  it("claims nothing when the model fails", async () => {
    const r = await compare(segs("s", "Hi."), segs("v", "Hi."), async () => "sorry");
    expect(r.ok).toBe(false);
  });
});

describe("speech into signing", () => {
  const said = (o: object) => ({ spoken_line: "s1", signed_lines: ["v1"], kind: "same", spoken_key: "", signed_key: "", ...o });
  const go = (spoken: string[], signed: string[], lines: object[], answers?: string[]) => compare(segs("g", ...signed), segs("a", ...spoken), model(lines, answers), "to-asl");

  it("raises a day that was said aloud and not seen in the signing, with each side in its place", async () => {
    const r = await go(["The report is due on Thursday."], ["You need to send the report."], [said({ spoken: "The report is due on Thursday.", signed: "You need to send the report.", kind: "number" })]);
    expect(r).toMatchObject({ ok: true, lines: [{ kind: "number", signed: "You need to send the report.", voiced: "The report is due on Thursday.", voicedKey: "Thursday", signedId: "g0", voicedIds: ["a0"] }] });
  });
  it("raises a sentence with a number that was not signed at all", async () => {
    const r = await go(["Bring two copies."], ["The meeting is in room four."], [said({ spoken: "Bring two copies.", signed_lines: [], signed: "", kind: "missing" })], ["differs"]);
    expect(r).toMatchObject({ lines: [{ kind: "missing", signed: "", voiced: "Bring two copies.", signedId: "" }] });
  });
  it("settles a line the model calls missing while it quotes the signs that carry it", async () => {
    const both = "If you can't come, please send me an email, and bring two copies.";
    const r = await go(["If you can't come, send me an email."], [both], [said({ spoken: "If you can't come, send me an email.", signed: both, kind: "missing" })]);
    expect(r).toMatchObject({ lines: [{ kind: "same" }] });
  });
  it("stays silent about a greeting or a detail nobody would act on, but does not call it a match", async () => {
    const r = await go(["Thanks for joining us today."], ["The meeting starts."], [said({ spoken: "Thanks for joining us today.", signed_lines: [], signed: "", kind: "missing" })], ["differs"]);
    expect(r).toMatchObject({ lines: [{ kind: "same", quiet: true }] });
  });
  it("does not raise another name for a thing, because our reading of signs is often the one that slipped", async () => {
    const r = await go(["The board is over there."], ["The screen is over there."], [said({ spoken: "The board is over there.", signed: "The screen is over there.", kind: "thing" })], ["differs"]);
    expect(r).toMatchObject({ lines: [{ kind: "same", quiet: true }] });
  });
  it("raises a reversed permission even when only the signing holds the not", async () => {
    const r = await go(["You can park here."], ["You cannot park here."], [said({ spoken: "You can park here.", signed: "You cannot park here.", kind: "opposite" })], ["differs"]);
    expect(r).toMatchObject({ lines: [{ kind: "opposite" }] });
  });
  it("raises a changed day whatever the model called the difference", async () => {
    const r = await go(["Open until eleven on Thursday."], ["On Friday it closes at 11."], [said({ spoken: "Open until eleven on Thursday.", signed: "On Friday it closes at 11." })]);
    expect(r).toMatchObject({ lines: [{ kind: "number", voicedKey: "Thursday" }] });
  });
  it("reads a sentence that seems missing a second time before raising it", async () => {
    const r = await go(["You don't need to bring your own machine."], ["Use the machine we provide."], [said({ spoken: "You don't need to bring your own machine.", signed_lines: [], signed: "", kind: "missing" })], ["same"]);
    expect(r).toMatchObject({ lines: [{ kind: "same" }] });
  });
  it("joins speech that was cut at a breath into whole sentences", () => {
    expect(joined(segs("a", "They can apply", "by Friday.", "Thank you.")).map((s) => s.text)).toEqual(["They can apply by Friday.", "Thank you."]);
  });
  it.each([["You do not need a form.", true], ["Call me if it breaks.", true], ["It costs forty dollars.", true], ["Nice to see you.", false]])("weighs %s", (text, yes) => expect(weighty(text)).toBe(yes));
});

describe("same quantities, different instructions", () => {
  const check = (spoken: string, signed: string, answer: string) =>
    compare(segs("g", signed), segs("a", spoken), model([{
      spoken_line: "s1", signed_lines: ["v1"], kind: "same", spoken, signed,
    }], [answer]), "to-asl");

  it.each([
    ["Switch from March to April.", "Switch from April to March.", "number"],
    ["Each person gets six.", "Six altogether.", "number"],
    ["Return by eight.", "Return after eight.", "number"],
    ["Call if it opens.", "Call if it closes.", "condition"],
    ["Leave the keys out.", "Include the keys.", "opposite"],
  ])("checks the meaning a second time for %s", async (source, target, kind) => {
    expect(await check(source, target, "differs")).toMatchObject({ lines: [{ kind }] });
    expect(await check(source, target, "same")).toMatchObject({ lines: [{ kind: "same" }] });
  });
  it("does not manufacture an alert from an omitted second opinion", async () => {
    expect(await check("Return by eight.", "Come back by eight.", "unknown")).toMatchObject({ lines: [{ kind: "same" }] });
  });
  it("accepts a verified conversion but retains an incorrect one", async () => {
    const source = "Wait sixty minutes.";
    expect(await check(source, "Wait one hour.", "same")).toMatchObject({ lines: [{ kind: "same" }] });
    expect(await check(source, "Wait two hours.", "differs")).toMatchObject({ lines: [{ kind: "number" }] });
  });
  it("keeps the entire amount including source spacing", async () => {
    const amount = "one thousand  two hundred and one";
    expect(await check(`Pay ${amount} dollars.`, "Pay $1200.", "same")).toMatchObject({ lines: [{ kind: "number", voicedKey: amount }] });
  });
});

describe("production recheck of the meeting", () => {
  const replay = (spoken: string, signed: string, answer: string) =>
    compare(segs("g", signed), segs("a", spoken), model([{
      spoken_line: "s1", signed_lines: ["v1"], kind: "same", spoken, signed,
    }], [answer]), "to-asl");
  it("a meeting moving to a day is not a clock expression", async () => {
    const result = await replay("The team meeting moves to Thursday at ten.", "The team meeting will be at 10:00.", "same");
    expect(result).toMatchObject({ lines: [{ kind: "number", voicedKey: "Thursday" }] });
  });
  it("a valid time conversion cannot erase a missing day", async () => {
    const result = await replay("Meet on Tuesday at twenty past eight.", "Meet at 8:20.", "same");
    expect(result).toMatchObject({ lines: [{ kind: "number", voicedKey: "Tuesday" }] });
  });
  it("still accepts an equivalent time reading", async () => {
    expect(await replay("Arrive at twenty past eight.", "Arrive at 8:20.", "same")).toMatchObject({ lines: [{ kind: "same" }] });
  });
  it("a sentence break alone does not change the condition", async () => {
    const result = await replay("If you can't come, please email me and bring two copies.", "If you can't come, please email me. Bring two copies.", "differs");
    expect(result).toMatchObject({ lines: [{ kind: "same" }] });
  });
});

it.each([
  ["Submit by six on Monday.", "Submit after six on Monday.", "number"],
  ["Check in after 8 pm.", "Check in by 8 pm.", "number"],
  ["Submit by six on Monday.", "Submit no later than six on Monday.", "same"],
  ["Call after lunch by 8 pm.", "Call by 8 pm after lunch.", "same"],
  ["Free for orders over $30.", "Free for orders of $30 or more.", "number"],
  ["Groups of ten or fewer.", "Groups of under ten.", "number"],
  ["Hand over ten dollars or more.", "Give at least ten dollars.", "same"],
  ["Entry costs less than 10 dollars.", "Entry costs 10 dollars or less.", "number"],
  ["Meals for at least ten guests.", "Meals for more than ten guests.", "number"],
  ["There are no more than ten seats.", "There are at most ten seats.", "same"],
  ["We need four boxes of six each.", "We need 24 packed six per box.", "same"],
  ["Pay on Monday for the Tuesday class.", "Pay the day before the Tuesday class.", "same"],
  ["I never got either of the two cards.", "Neither card arrived.", "same"],
])("checks exact boundaries and implicit quantities in %s", async (spoken, signed, kind) => {
  const result = await compare(segs("g", signed), segs("a", spoken), model([{
    spoken_line: "s1", signed_lines: ["v1"], kind: "same", spoken, signed,
  }], ["same"]), "to-asl");
  expect(result).toMatchObject({ lines: [{ kind }] });
});
