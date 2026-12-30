import type { Kind, Seg } from "../../shared/types";
import { terms } from "../api";

export type LiveEvent =
  | { type: "queue"; position: number | null }
  | { type: "on" }
  | { type: "signing"; on: boolean }
  | { type: "partial"; side: "signed" | "voiced"; text: string }
  | { type: "final"; side: "signed" | "voiced"; segs: Seg[] }
  | { type: "end"; reason: string };

/** Open one live session. The server keeps the credential; this page only sends and receives SDP. */
export async function openLive(stream: MediaStream, on: (e: LiveEvent) => void): Promise<() => void> {
  await terms();
  const post = async (path: string, body?: string) => {
    const res = await fetch(path, { method: "POST", body });
    if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Live mode did not start.");
    return res;
  };
  const { call, iceServers } = (await (await post("/api/live")).json()) as { call: string; iceServers: RTCIceServer[] };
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
  channel.onmessage = ({ data }) => {
    const e = JSON.parse(data as string);
    const side = String(e.type).startsWith("slr.") ? "signed" : "voiced";
    const at = Date.now() / 1000;
    if (e.type === "session.waiting") on({ type: "queue", position: e.queue_position ?? null });
    else if (e.type === "session.admitted") on({ type: "on" });
    else if (e.type === "sign_activity_detection.activity") on({ type: "signing", on: e.state === "signing" });
    else if (e.type === "slr.transcript.delta" || e.type === "asr.transcript.delta") on({ type: "partial", side, text: e.text ?? "" });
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
