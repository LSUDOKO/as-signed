import type { Kind, Seg, Way } from "../../shared/types";
import { facts } from "../../shared/numbers";
import { terms } from "../api";

export type LiveEvent =
  | { type: "queue"; position: number | null }
  | { type: "on" }
  | { type: "signing"; on: boolean }
  | { type: "partial"; side: "signed" | "voiced"; text: string }
  | { type: "final"; side: "signed" | "voiced"; segs: Seg[] }
  | { type: "end"; reason: string };

/** Open one live session. The server keeps the credential; this page only sends and receives SDP. */
export async function openLive(stream: MediaStream, way: Way, on: (e: LiveEvent) => void): Promise<() => void> {
  await terms();
  const post = async (path: string, body?: string) => {
    const res = await fetch(path, { method: "POST", body });
    if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Live mode did not start.");
    return res;
  };
  const { call, iceServers } = (await (await post(`/api/live?way=${way}`)).json()) as { call: string; iceServers: RTCIceServer[] };
  const pc = new RTCPeerConnection({ iceServers });
  let open = true;
  const close = (reason = "closed") => {
    if (!open) return;
    open = false;
    pc.close();
    removeEventListener("pagehide", leave);
    void fetch(`/api/live/${call}`, { method: "DELETE", keepalive: true });
    on({ type: "end", reason });
  };
  const leave = () => close();
  addEventListener("pagehide", leave);

  // Sign-Speak needs the audio section before the video.
  for (const track of [...stream.getAudioTracks(), ...stream.getVideoTracks()]) pc.addTrack(track, stream);
  const channel = pc.createDataChannel("sign-speak-events");
  const reader = locking();
  const final = (segs: Seg[]) => { if (segs.length) on({ type: "final", side: "signed", segs }); };
  channel.onmessage = ({ data }) => {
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
    } else if (e.type === "session.ended") close(e.reason);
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
    const answer = await post(`/api/live/${call}`, pc.localDescription!.sdp);
    await pc.setRemoteDescription({ type: "answer", sdp: await answer.text() });
  } catch (e) {
    close("failed");
    throw e;
  }
  return () => close();
}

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
