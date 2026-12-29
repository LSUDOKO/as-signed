import { useEffect, useRef, useState } from "react";
import type { Line, Seg } from "../../shared/types";
import { compareSides } from "../api";
import { Icon, Mark } from "../ui";
import { mediaProblem } from "./Capture";
import { why } from "./Lines";
import { LAG, openLive, ready } from "./live";
import { Points } from "./Result";
import { recording } from "./webm";

const ENDED: Record<string, string> = {
  hung_up: "The live session reached its 3 minute limit.",
  quota_exceeded: "The Sign-Speak credit for this demo is used up.",
  waiting_timeout: "The queue is too long right now. Please try later, or record instead.",
  network: "The connection was lost.",
};

/** Eyes stay on the interpreter. The edge of the screen changes only when a line needs a check. */
export function Live({ points, onEnd, onExit }: { points: string[]; onEnd: (recording: Blob) => void; onExit: () => void }) {
  const view = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"start" | "queue" | "on" | "off">("start");
  const [note, setNote] = useState("Opening the camera");
  const [signing, setSigning] = useState(false);
  const [partial, setPartial] = useState({ signed: "", voiced: "" });
  const [voiced, setVoiced] = useState<Seg[]>([]);
  const [alerts, setAlerts] = useState<Line[]>([]);
  const alert = alerts[0];
  const all = useRef({ signed: [] as Seg[], voiced: [] as Seg[] });
  const shown = useRef(new Set<string>());
  const stop = useRef<() => void>(onExit);
  const [trouble, setTrouble] = useState(false);

  useEffect(() => {
    let gone = false;
    let hang = () => {};
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    const parts: Blob[] = [];
    let checking = false;
    let began = 0;

    let heard = -1;
    const check = async () => {
      const now = Date.now() / 1000;
      const open = all.current.signed.filter((s) => !shown.current.has(s.id)).slice(-6);
      // Ask again only when something new was said, or when a line has waited long enough.
      const due = open.some((s) => now - s.end > LAG);
      if (checking || !open.length || !all.current.voiced.length || (heard === all.current.voiced.length && !due)) return;
      checking = true;
      heard = all.current.voiced.length;
      const r = await compareSides(open, all.current.voiced.slice(-12));
      checking = false;
      if (gone) return;
      setTrouble(!r.ok);
      if (!r.ok) { heard = -1; return; }
      for (const s of open) {
        const lines = r.lines.filter((l) => l.signedId === s.id);
        const next = lines.map((l) => ready(l.near ? "missing" : l.kind, now - s.end));
        if (next.includes("wait")) continue;
        shown.current.add(s.id);
        const at = next.indexOf("show");
        if (at >= 0) { setAlerts((a) => [...a, lines[at]!]); navigator.vibrate?.([200, 100, 200]); }
      }
    };
    const timer = setInterval(check, 2000);

    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: "user" }, audio: true });
      } catch (e) { setPhase("off"); return setNote(mediaProblem(e)); }
      if (gone) return stream.getTracks().forEach((t) => t.stop());
      if (view.current) view.current.srcObject = stream;
      setNote("Connecting to Sign-Speak");
      recorder = new MediaRecorder(stream, { videoBitsPerSecond: 1_200_000 });
      recorder.ondataavailable = (e) => parts.push(e.data);
      const stopped = new Promise((done) => { recorder!.onstop = done; });
      let lasted = 0;
      const finish = () => {
        if (recorder!.state === "recording") { lasted = Date.now() - began; recorder!.stop(); }
        stream!.getTracks().forEach((t) => t.stop());
      };
      stop.current = async () => {
        hang();
        if (!began) return onExit();
        finish();
        await stopped;
        onEnd(await recording(parts, recorder!.mimeType, lasted));
      };
      try {
        hang = await openLive(stream, (e) => {
          if (gone) return;
          if (e.type === "queue") { setPhase("queue"); setNote(e.position ? `You are number ${e.position} in the queue` : "Waiting for a free place"); }
          if (e.type === "on") { setPhase("on"); recorder!.start(1000); began = Date.now(); }
          if (e.type === "signing") setSigning(e.on);
          if (e.type === "partial") setPartial((p) => ({ ...p, [e.side]: e.text }));
          if (e.type === "final") {
            all.current[e.side].push(...e.segs);
            setPartial((p) => ({ ...p, [e.side]: e.segs.map((s) => s.text).join(" ") || p[e.side] }));
            if (e.side === "voiced") setVoiced([...all.current.voiced]);
          }
          if (e.type === "end" && e.reason !== "closed") { finish(); setAlerts([]); setPhase("off"); setNote(ENDED[e.reason] ?? "The live session ended."); }
        });
        if (gone) hang();
      } catch (e) { setPhase("off"); setNote(e instanceof Error ? e.message : "Live mode did not start."); }
    })();
    return () => { gone = true; clearInterval(timer); hang(); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className={`live ${alert ? "alert" : ""}`}>
      <div className="edge" />
      <div className="now">
        {phase !== "on" ? (
          <><Mark busy={phase !== "off"} style={{ width: 110 }} /><h1 role="status">{note}</h1></>
        ) : alert ? (
          <>
            <p role="alert" style={{ fontSize: "1.5rem" }}>{why(alert)}</p>
            <p className={`big c-signed ${(alert.signedKey || alert.signed).length > 22 ? "long" : ""}`}>{alert.signedKey || alert.signed}</p>
            <p className="big long c-voiced">{alert.voicedKey || alert.voiced || "Not voiced yet"}</p>
            <button className="btn warm" onClick={() => setAlerts((a) => a.slice(1))}><Icon name="check" /> I saw it{alerts.length > 1 ? `, ${alerts.length - 1} more` : ""}</button>
          </>
        ) : (
          <>
            <Mark style={{ width: 90 }} />
            <h1 className="big" style={{ fontSize: "clamp(2.4rem, 7vw, 6rem)" }}>{signing ? "Reading your signing" : "Watching and listening"}</h1>
            <div className="caps">
              <p><small className="c-signed">Signed</small><br />{partial.signed}</p>
              <p><small className="c-voiced">Voiced</small><br />{partial.voiced}</p>
            </div>
            {trouble && <p role="status" className="c-voiced">We cannot compare the two sides right now. The recording is checked again when you end.</p>}
            <div className="caps"><Points points={points} voiced={voiced} live /></div>
          </>
        )}
      </div>
      <div className="foot">
        <video ref={view} autoPlay muted playsInline aria-label="Your camera" />
        <button className="btn main" onClick={() => stop.current()}>{all.current.signed.length || phase === "on" ? "End and review" : "Close"}</button>
      </div>
    </div>
  );
}
