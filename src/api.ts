import type { Compared, Seg, Way } from "../shared/types";

export type Side = { status: string; model: string; confidence: number | null; segments: Seg[]; error: string | null };
export type Session = {
  title: string;
  /** Where the picture comes from: a sample, a recording, or null when only text is left. */
  video: string | null;
  /** An avatar signed this, not a person. */
  avatar: boolean;
  scene: string;
  /** Which side the interpreter was working towards. */
  way: Way;
  /** Practice uses a separate voice track, unrelated to the timestamps in the avatar clip. */
  practice?: boolean;
  signed: Side;
  voiced: Side;
  compared: Compared;
};
export type Sample = { id: string; title: string; about: string; script: string[]; voicing: string[]; signed: Side; voiced: Side; compared: Compared };

/** Sign-Speak asks everyone who uses its service to accept its terms first. The answer stays on this device. */
const TERMS = "as-signed.terms";
export const termsAccepted = () => localStorage.getItem(TERMS) === "yes";
export const acceptTerms = () => localStorage.setItem(TERMS, "yes");
let gate: (() => Promise<boolean>) | null = null;
/** The page hands over the dialog that asks. */
export const askTermsWith = (ask: typeof gate) => { gate = ask; };
/** Nothing goes to Sign-Speak before the person has said yes. */
export async function terms(): Promise<void> {
  if (termsAccepted() || (await gate?.())) return;
  throw new Error("Sign-Speak's terms were not accepted, so nothing was sent.");
}

async function call(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, init).catch(() => {
    throw new Error("No connection. Check your internet and try again.");
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Something went wrong. Please try again.");
  return res;
}
const post = (path: string, body: unknown, signal?: AbortSignal) => call(path, { signal, method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getSample = async (id: string): Promise<Sample> => (await call(`/samples/${id}.json`)).json();
/** A failed comparison must not lose a finished reading, so it comes back as an answer and both sides are still shown. */
export const compareSides = (signed: Seg[], voiced: Seg[], way: Way = "to-voice", signal?: AbortSignal, live = false): Promise<Compared> =>
  !signed.length || !voiced.length ? Promise.resolve({ ok: false, reason: "We need both signing and speech to compare." }) :
  post("/api/compare", { signed, voiced, way, ...(live && { live }) }, signal).then((r) => r.json() as Promise<Compared>).catch((e: Error) => ({ ok: false, reason: e.message }));

/** Upload one recording and wait until the wanted sides have been read. */
export async function read(file: Blob, want: "both" | "signed" | "voiced", hint: string): Promise<{ signed: Side | null; voiced: Side | null }> {
  await terms();
  const started = (await (
    await call(`/api/read?${new URLSearchParams({ want, hint })}`, { method: "POST", headers: { "content-type": file.type.split(";")[0] || "video/mp4" }, body: file })
  ).json()) as Record<string, string | null>;
  const query = new URLSearchParams(Object.entries(started).filter((e): e is [string, string] => !!e[1]));
  let lost = 0;
  for (let i = 0; i < 150; i++) {
    await pause(i < 5 ? 1000 : 2000);
    type Answer = { done: boolean; signed: Side | null; voiced: Side | null };
    // One lost answer is not a lost recording: the jobs keep running, so ask again.
    const r = await call(`/api/read?${query}`).then((res) => res.json() as Promise<Answer>).catch((e: Error) => {
      if (++lost > 4) throw new Error(e instanceof SyntaxError ? "The connection keeps dropping. Please try again." : e.message);
      return null;
    });
    if (!r?.done) continue;
    const failed = [r.signed, r.voiced].find((s) => s && s.status !== "completed");
    if (failed) throw new Error(failed.error ?? "Sign-Speak could not read this recording.");
    return r;
  }
  throw new Error("This is taking too long. Please try again in a minute.");
}

/** False when today's share of the Sign-Speak credit is used up. */
export const liveOpen = () => call("/api/open").then((r) => r.json() as Promise<{ open: boolean }>).then((r) => r.open, () => true);

/** Ask an avatar to sign some English. Resolves to a video address. */
export async function toAsl(text: string): Promise<string> {
  await terms();
  const { id } = (await (await post("/api/sign", { text })).json()) as { id: string };
  for (let i = 0; i < 90; i++) {
    await pause(1500);
    const r = (await (await call(`/api/sign?id=${id}`)).json()) as { status: string; url: string | null; error: string | null };
    if (r.status === "completed" && r.url) return r.url;
    if (r.status === "failed") throw new Error(r.error ?? "The avatar could not sign this.");
  }
  throw new Error("The avatar is busy. Please try again in a minute.");
}

export const speak = async (text: string): Promise<Blob> => { await terms(); return (await post("/api/say", { text })).blob(); };
export const sendCorrection = async (segment: string, correction: string) => { await terms(); return post("/api/feedback", { segment, correction }); };

export const SCENES = {
  clinic: { name: "Routine appointment", hint: "A patient talking with a doctor at a routine appointment." },
  interview: { name: "Work or job interview", hint: "A job interview or a meeting at work." },
  school: { name: "School", hint: "A parent talking with a teacher at a school meeting." },
  home: { name: "Home or landlord", hint: "A tenant talking with a landlord." },
  other: { name: "Something else", hint: "" },
} as const;
export type Scene = keyof typeof SCENES;

/** Key points stay on this device. */
const KEY = "as-signed.points";
export const loadPoints = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
export const savePoints = (p: string[]) => localStorage.setItem(KEY, JSON.stringify(p));
export const pointSegs = (p: string[]): Seg[] => p.map((text, i) => ({ id: `p${i}`, start: 0, end: 0, text }));
