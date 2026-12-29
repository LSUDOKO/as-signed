import { api } from "./signspeak";

/**
 * The Sign-Speak credit is finite and has to last until judging ends on 5 January 2027.
 * 53 of 100 were used while building. Each day opens a little more, and what a day leaves over stays for the next.
 */
const FROM = Date.UTC(2026, 11, 29);
const DAY = 24 * 3600_000;
export const allowed = (now: number) => Math.min(98, 54 + 6.3 * Math.floor((now - FROM) / DAY));

let seen = { at: 0, used: 0 };

/** True while there is credit to spend. If Sign-Speak cannot say, the daily counts still hold. */
export async function funded(key: string, now = Date.now()): Promise<boolean> {
  if (now - seen.at > 30_000) {
    const used = await api(key, "GET", `/usage?start_time=${FROM / 1000}&end_time=${Math.ceil(now / 1000) + 60}`)
      .then((r) => r.json() as Promise<{ data: { credits: number }[] }>)
      .then((u) => u.data.reduce((sum, row) => sum + row.credits, 0))
      .catch(() => seen.used);
    seen = { at: now, used };
  }
  return seen.used < allowed(now);
}
