import { beforeEach, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(readonly ctx: unknown) {} } }));
const { newCode, STALE, WAIT, Watch } = await import("../worker/watch");
const word = { about: "Said aloud. We did not see it signed.", title: "Thursday", text: "“The team meeting moves to Thursday at ten.”" };

const make = () => {
  const kept = new Map<string, unknown>();
  const storage = { get: async (k: string) => kept.get(k), put: async (k: string, v: unknown) => void kept.set(k, v), setAlarm: async () => {}, deleteAll: async () => kept.clear() };
  return { kept, watch: new (Watch as unknown as new (ctx: unknown) => InstanceType<typeof Watch>)({ storage }) };
};
beforeEach(() => { vi.useFakeTimers(); });

it("gives a waiting watch the word at once, and takes it off again", async () => {
  const { watch, kept } = make();
  expect(await watch.open("secret")).toBe(true);
  const first = watch.listen("secret", 0);
  await vi.advanceTimersByTimeAsync(100);
  expect(await watch.send(word)).toBe(true);
  const got = (await first)!;
  expect(got.word).toEqual(word);
  const second = watch.listen("secret", got.seq);
  await vi.advanceTimersByTimeAsync(100);
  await watch.send(null);
  expect((await second)!.word).toBeNull();
  // What was said is never written down.
  expect(JSON.stringify([...kept])).not.toContain("Thursday");
});

it("lets only the watch read, and only an open code receive", async () => {
  const { watch } = make();
  expect(await watch.send(word)).toBeNull();
  await watch.open("secret");
  expect(await watch.open("other")).toBe(false);
  expect(await watch.listen("other", 0)).toBeNull();
  expect(await watch.listen("", 0)).toBeNull();
  await watch.alarm();
  expect(await watch.listen("secret", 0)).toBeNull();
});

it("says so when no watch is listening", async () => {
  const { watch } = make();
  await watch.open("secret");
  expect(await watch.send(null)).toBe(false);
  const waiting = watch.listen("secret", (await watch.listen("secret", 0))!.seq);
  await vi.advanceTimersByTimeAsync(WAIT);
  expect((await waiting)!.word).toBeNull();
  await vi.advanceTimersByTimeAsync(6000);
  expect(await watch.send(word)).toBe(false);
});

it("stops looking live when the page goes away without a word", async () => {
  const { watch } = make();
  await watch.open("secret");
  await watch.send({ ...word, quiet: true });
  const { seq } = (await watch.listen("secret", 0))!;
  await vi.advanceTimersByTimeAsync(20_000);
  await watch.send({ ...word, quiet: true });
  // The page repeated itself, so nothing is new and nothing has ended.
  const still = watch.listen("secret", seq);
  await vi.advanceTimersByTimeAsync(WAIT);
  expect(await still).toEqual({ seq, word: { ...word, quiet: true } });
  await vi.advanceTimersByTimeAsync(STALE);
  const gone = (await watch.listen("secret", seq))!;
  expect(gone.word).toBeNull();
  expect(gone.seq).toBeGreaterThan(seq);
});

it("makes codes without letters that look alike", () => {
  for (let i = 0; i < 200; i++) expect(newCode()).toMatch(/^[ACDEFHJKLMNPQRTUVWXY3479]{6}$/);
});
