import { afterEach, expect, it, vi } from "vitest";
import { allowed, funded } from "../worker/credit";

const day = (d: number) => Date.UTC(2026, 11, 29 + d, 12);
const usage = (...credits: number[]) => vi.stubGlobal("fetch", async () => Response.json({ data: credits.map((c) => ({ credits: c })) }));
afterEach(() => vi.unstubAllGlobals());

it("opens a little more each day and never more than there is", () => {
  expect(allowed(day(1))).toBeCloseTo(72);
  expect(allowed(day(4))).toBeCloseTo(82.4);
  expect(allowed(day(7))).toBe(98);
  expect(allowed(day(60))).toBe(98);
});

it("stops when the reported credits reach the day's share, and keeps the last answer if the report fails", async () => {
  usage(60, 11);
  expect(await funded("k", day(1))).toBe(true);
  usage(60, 13);
  expect(await funded("k", day(1) + 60_000)).toBe(false);
  vi.stubGlobal("fetch", async () => { throw new Error("down"); });
  expect(await funded("k", day(1) + 120_000)).toBe(false);
  expect(await funded("k", day(3))).toBe(true);
});
