import type { Word } from "../shared/types";

/** The code of the linked watch. It works for a few hours and stays on this device. */
const KEY = "as-signed.watch";
export const watchCode = () => localStorage.getItem(KEY) ?? "";
export const unlink = () => localStorage.removeItem(KEY);
/** True when the watch we were linked to is gone. */
let gone = false;

async function send(code: string, word: Word | null): Promise<boolean> {
  const res = await fetch(`/api/watch/${code}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ word }), keepalive: true, signal: AbortSignal.timeout(8000) })
    .catch(() => { throw new Error("No connection. Check your internet and try again."); });
  const answer = (await res.json().catch(() => ({}))) as { listening?: boolean; error?: string };
  if (res.status === 404 && code === watchCode()) { unlink(); gone = true; }
  if (!res.ok) throw new Error(answer.error ?? "The watch could not be linked. Please try again.");
  return !!answer.listening;
}

export async function link(typed: string): Promise<void> {
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 6) throw new Error("The code on the watch has 6 letters or digits.");
  await send(code, null);
  localStorage.setItem(KEY, code);
  gone = false;
}

let last: Promise<unknown> = Promise.resolve();
/** Shows a word on the linked watch, or null when no session runs. One after the other, so the newest wins. False when the watch did not get it. */
export function tell(word: Word | null): Promise<boolean> {
  const code = watchCode();
  if (!code) return Promise.resolve(!gone);
  // A small screen, and the server refuses empty or very long text.
  const cut = (s: string, most: number) => (s.length > most ? `${s.slice(0, most - 1)}…` : s) || "Look at the live page";
  const short = word && { ...word, about: cut(word.about, 120), title: cut(word.title, 120), text: cut(word.text, 300) };
  const sent = last.then(() => send(code, short)).catch(() => false);
  last = sent;
  return sent;
}
