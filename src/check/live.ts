import type { Kind, Line, Seg, Way } from "../../shared/types";
import { facts } from "../../shared/numbers";
import { terms } from "../api";

export type LiveEvent =
  | { type: "queue"; position: number | null }
  | { type: "on" }
  | { type: "signing"; on: boolean }
  /** The connection cannot carry the picture, so what is read from it cannot be trusted. */
  | { type: "weak" }
  | { type: "partial"; side: "signed" | "voiced"; text: string }
  | { type: "final"; side: "signed" | "voiced"; segs: Seg[] }
  | { type: "end"; reason: string };

/** Open one live session. The server keeps the credential; this page only sends and receives SDP. */
export async function openLive(stream: MediaStream, way: Way, on: (e: LiveEvent) => void, signal: AbortSignal): Promise<void> {
  await terms();
  if (signal.aborted) return;
  const post = async (path: string, body?: string) => {
    const res = await fetch(path, { method: "POST", body, signal: body === undefined ? undefined : signal }).catch(() => { throw new Error("The connection was lost. Check your internet, then start again."); });
    if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Live mode did not start.");
    return res;
  };
  const { call, iceServers } = (await (await post(`/api/live?way=${way}`)).json()) as { call: string; iceServers: RTCIceServer[] };
  // A user can close the screen while the server is still opening their call.
  const endCall = () => void fetch(`/api/live/${call}`, { method: "DELETE", keepalive: true }).catch(() => {});
  if (signal.aborted) return endCall();
  let pc: RTCPeerConnection;
  try { pc = new RTCPeerConnection({ iceServers }); }
  catch (e) { endCall(); throw e; }
  let open = true;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const close = (reason?: string) => {
    if (!open) return;
    open = false;
    clearInterval(watch);
    clearTimeout(deadline);
    pc.close();
    signal.removeEventListener("abort", leave);
    endCall();
    if (reason) on({ type: "end", reason });
  };
  const leave = () => close();
  signal.addEventListener("abort", leave);
  const source = stream.getVideoTracks()[0]?.getSettings().height ?? 0;
  const watch = setInterval(async () => {
    for (const [, s] of (await pc.getStats()) as unknown as Map<string, Sent>) if (s.type === "outbound-rtp" && s.kind === "video" && weak(s, source)) on({ type: "weak" });
  }, 1500);

  // Sign-Speak needs the audio section before the video.
  for (const track of [...stream.getAudioTracks(), ...stream.getVideoTracks()]) {
    const sender = pc.addTrack(track, stream);
    if (track.kind !== "video") continue;
    // On a poor connection, drop some frames before shrinking the hands.
    const p = sender.getParameters();
    void sender.setParameters({ ...p, degradationPreference: "maintain-resolution" }).catch(() => {});
  }
  const channel = pc.createDataChannel("sign-speak-events");
  const reader = locking();
  const final = (segs: Seg[]) => { if (segs.length) on({ type: "final", side: "signed", segs }); };
  // An open media connection alone cannot deliver interpretation alerts.
  channel.onerror = channel.onclose = () => close("network");
  channel.onmessage = ({ data }) => {
    if (!open) return;
    const e = JSON.parse(data as string);
    const side = String(e.type).startsWith("slr.") ? "signed" : "voiced";
    const at = Date.now() / 1000;
    if (e.type === "session.waiting") on({ type: "queue", position: e.queue_position ?? null });
    else if (e.type === "session.admitted") {
      if (way === "to-asl") channel.send(JSON.stringify({ type: "slr.start", event_id: crypto.randomUUID() }));
      on({ type: "on" });
    }
    else if (e.type === "sign_activity_detection.activity") on({ type: "signing", on: e.state === "signing" });
    else if (e.type === "slr.transcript.delta" || e.type === "asr.transcript.delta") {
      const open = side === "signed" && way === "to-asl" ? ((e.segments ?? []) as (Seg & { status?: string })[]) : null;
      on({ type: "partial", side, text: open ? open.slice(-2).map((s) => s.text).join(" ") : (e.text ?? "") });
      if (open) final(reader(open, at));
    }
    else if (e.type === "slr.transcript.done" && way === "to-asl") final(reader(e.segments ?? [], at, true));
    else if (e.type === "slr.transcript.done" || e.type === "asr.transcript.done") {
      const segs = (e.segments?.length ? e.segments : [{ id: e.item_id, text: e.text }]) as Seg[];
      // The two sides count time from different moments, so live lines are ordered by arrival.
      on({ type: "final", side, segs: segs.filter((s) => s.text?.trim()).map((s) => ({ id: s.id, text: s.text, start: at, end: at })) });
    } else if (e.type === "session.ended") close(e.reason || "ended");
    else if (e.type === "error" && e.error?.fatal) close(e.error.code ?? "error");
  };
  pc.onconnectionstatechange = () => { if (pc.connectionState === "failed") close("network"); };

  try {
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise<void>((done) => {
      if (pc.iceGatheringState === "complete") return done();
      pc.onicegatheringstatechange = () => pc.iceGatheringState === "complete" && done();
      setTimeout(done, 4000);
    });
    if (!open) return;
    const answer = await post(`/api/live/${call}`, pc.localDescription!.sdp);
    const sdp = await answer.text();
    if (!open) return;
    // Mirror the server alarm (worker/limits.ts) even if session.ended never arrives.
    deadline = setTimeout(() => close("hung_up"), 3 * 60_000);
    await pc.setRemoteDescription({ type: "answer", sdp });
  } catch (e) {
    close();
    throw e;
  }
}

export type Sent = { type: string; kind?: string; frameHeight?: number; framesPerSecond?: number; qualityLimitationReason?: string };
/**
 * On a weak connection the browser quietly shrinks the picture. At 320 x 240 IRIS 5 read "Thank you for watching this video"
 * from a signer who said nothing of the kind, and faithful signing raised false alarms.
 */
export const weak = (s: Sent, source: number) =>
  s.qualityLimitationReason === "bandwidth" && ((s.frameHeight ?? source) <= source * 0.75 || (s.framesPerSecond ?? 30) < 15);

type Part = Seg & { status?: string };
/**
 * Continuous reading repeats every segment since the start, so each one is passed on once, when it is final.
 * A final text can drop a number that an earlier draft held ("will be at 10 o'clock"). It was seen, so that draft is passed on too.
 */
export function locking() {
  const locked = new Map<string, string>();
  const drafts = new Map<string, string>();
  return (segs: Part[], at: number, end = false): Seg[] => {
    const fresh = segs.filter((s) => s.text?.trim() && !locked.has(s.id) && (end || s.status === "final"));
    for (const s of segs) if (!fresh.includes(s) && !locked.has(s.id)) for (const f of facts(s.text)) drafts.set(f, s.text);
    if (!fresh.length) return [];
    for (const s of fresh) locked.set(s.id, s.text);
    const kept = new Set([...locked.values()].flatMap(facts));
    // A draft of a segment that is still open may yet become final by itself.
    const open = new Set(segs.filter((s) => !locked.has(s.id)).flatMap((s) => facts(s.text)));
    const dropped = [...drafts].filter(([f]) => !kept.has(f) && !open.has(f));
    for (const [f, text] of dropped) { drafts.delete(f); locked.set(`draft-${f}`, text); }
    return [...dropped.map(([f, text]) => ({ id: `draft-${f}`, text })), ...fresh].map((s) => ({ id: s.id, text: s.text, start: at, end: at }));
  };
}

/** An interpreter signs a few seconds behind, and the reading locks a little later. */
export const LAG_ASL = 9;

/** How long an interpreter may still be catching up before a statement counts as not voiced. */
export const LAG = 12;

/**
 * What to do with a line now. A changed number or name, or a flipped "not", is already wrong, so it is shown at once.
 * A missing statement or condition may still be on its way, so it waits.
 */
export function ready(kind: Kind, age: number): "show" | "wait" | "done" {
  if (kind === "same") return "done";
  if (kind === "number" || kind === "opposite" || kind === "thing") return "show";
  return age > LAG ? "show" : "wait";
}

/** One spoken sentence gives one alert. Two facts that were lost in it are shown together. */
export function oncePerSentence(lines: Line[]): Line[] {
  const out = new Map<string, Line>();
  for (const l of lines) {
    if (l.kind === "same") continue;
    const id = l.voicedIds[0] ?? l.id;
    const first = out.get(id);
    const known = facts(first?.voicedKey ?? "");
    if (!first) out.set(id, l);
    else if (facts(l.voicedKey).some((f) => !known.includes(f))) out.set(id, { ...first, voicedKey: `${first.voicedKey}, ${l.voicedKey}` });
  }
  return [...out.values()];
}

/**
 * True when a fact this alert calls missing turned up in the signing while the comparison ran.
 * That is a reason to read again, not proof: the same day may have been signed about something else.
 */
export function arrivedLate(line: Line, sent: Seg[], now: Seg[]): boolean {
  const known = new Set(sent.flatMap((s) => facts(s.text)));
  const fresh = new Set(now.flatMap((s) => facts(s.text)).filter((f) => !known.has(f)));
  return facts(line.voicedKey || line.voiced).some((f) => fresh.has(f));
}

/** Seconds to wait for one live comparison. Later than this, the conversation has moved on. */
export const PATIENCE = 20;
/** Seconds until the next try after this many failures in a row. A server in trouble is not helped by one request a second. */
export const backoff = (failures: number) => Math.min(15, 2 ** (failures - 1));

/**
 * IRIS 5 reads "two copies" as "a copy" again and again. That is worth a quiet word, not a yellow screen.
 * Only this phrase, because we recorded it. "Two tablets" signed as "a tablet" must still fill the screen.
 */
export function faint(line: Line): boolean {
  const lost = facts(line.voiced).filter((f) => !facts(line.signed).includes(f));
  return lost.length === 1 && lost[0] === facts("2")[0] && /\b(?:2|two) copies\b/i.test(line.voiced) && /\b(?:a|one) copy\b/i.test(line.signed);
}

/** Signing older than this was about something else. A day signed two minutes ago does not mean today's day was signed. */
export const MEMORY = 25;
export const since = (signed: Seg[], due: Seg[]): Seg[] => {
  const first = Math.min(...due.map((s) => s.start));
  return signed.slice(-12).filter((s) => s.end > first - MEMORY);
};

/** A sentence heard this soon after the start began before we were watching, so its signing may be missing for that reason alone. */
export const SETTLE = 3;

const wordsOf = (text: string) => new Set(text.toLowerCase().match(/[a-z']{4,}|\d+/g) ?? []);
/** Live reading repeats itself. Only the one or two sentences that are about the same thing are worth showing next to an alert. */
export function readAs(line: Line): string {
  const about = wordsOf(line.voiced);
  const read = [...new Map(line.signed.split(/(?<=[.!?])\s+/).map((s) => [s.toLowerCase(), s])).values()].map((s) => ({ s, shared: [...wordsOf(s)].filter((w) => about.has(w)).length }));
  const best = [...read].sort((a, b) => b.shared - a.shared).slice(0, 2).filter((x, i) => i === 0 || x.shared > 0);
  return read.filter((x) => best.includes(x)).map((x) => x.s).join(" ");
}

/** A missing weekday can be checked sooner when the interpreter has already
 * reached the next sentence. Drafts can veto a check but never trigger one. */
export function earlyDay(spoken: Seg, next: Seg | undefined, signed: Seg[], draft: string, now: number) {
  if (!next || now - spoken.end < 5 || !/[.!?]$/.test(spoken.text)) return;
  const details = facts(spoken.text);
  const day = details.find(f => f.endsWith("day"));
  const number = details.find(f => /^\d/.test(f));
  if (!day || !number || details.length !== 2 || facts(draft).includes(day)) return;
  const recent = since(signed, [spoken]);
  if (recent.some(s => facts(s.text).includes(day))) return;
  const locked = recent.filter(s => s.end > spoken.end && !s.id.startsWith("draft-")).map(s => s.text).join(" ");
  if (!facts(locked).includes(number)) return;
  // Require a distinctive word from the following sentence after the number.
  const before = wordsOf(spoken.text);
  const after = [...wordsOf(next.text)].filter(w => !before.has(w) && !/^(this|that|with|have|will|from|they|your|there|about|would|could|should|please|then|when|what|were|just)$/.test(w));
  for (const match of locked.toLowerCase().matchAll(/[a-z']{4,}/g)) {
    if (after.includes(match[0]) && facts(locked.slice(0, match.index)).includes(number)) return day;
  }
}
