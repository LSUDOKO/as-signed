import { useEffect, useRef, useState } from "react";
import { BLANK, Icon } from "../ui";
import { recording } from "./webm";

const type = (kinds: string[]) => kinds.find((k) => MediaRecorder.isTypeSupported(k));
const camera = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };

export const mediaProblem = (e: unknown) =>
  e instanceof DOMException && e.name === "NotAllowedError" ? "The browser blocked the camera or microphone. Allow them in the address bar, then try again."
  : e instanceof DOMException && e.name === "NotFoundError" ? "We could not find a camera or microphone on this device."
  : "The camera or microphone did not start. Close other apps that use it and try again.";

/** Record the camera, the microphone, or both. Stops by itself at the limit. */
export function Capture({ video, audio, seconds = 90, back, label, onDone }: { /** Film someone else, such as the interpreter. */ back?: boolean; video: boolean; audio: boolean; seconds?: number; label: string; onDone: (file: Blob) => void }) {
  const view = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>(null);
  const recorder = useRef<MediaRecorder>(null);
  const active = useRef(false);
  const [clip, setClip] = useState<Blob | null>(null);
  const [opening, setOpening] = useState(false);
  const [state, setState] = useState<"off" | "ready" | "rec" | "finishing">("off");
  const [left, setLeft] = useState(seconds);
  const [problem, setProblem] = useState("");
  const release = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (view.current) view.current.srcObject = null;
  };
  // Consent withdrawal also unmounts the local player and revokes its URL.
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (recorder.current) recorder.current.onstop = null;
      release();
    };
  }, []);
  useEffect(() => {
    if (state !== "rec") return;
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const s = Math.ceil((end - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0 && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  const open = async () => {
    setProblem("");
    setOpening(true);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: video && { ...camera, facingMode: back ? "environment" : "user" }, audio: audio && { echoCancellation: true, noiseSuppression: true } });
      if (!active.current) { release(); return false; }
      if (view.current) view.current.srcObject = stream.current;
      setState("ready");
      return true;
    } catch (e) {
      release();
      setProblem(mediaProblem(e));
      return false;
    } finally { setOpening(false); }
  };
  const start = async () => {
    if (state === "off" && !(await open())) return;
    try {
      const mime = video ? type(["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]) : type(["audio/webm;codecs=opus", "audio/mp4"]);
      const r = new MediaRecorder(stream.current!, { mimeType: mime, videoBitsPerSecond: 1_500_000 });
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      const began = Date.now();
      r.onstop = async () => {
        // Manual stop, hardware interruption and expiry all require a separate upload choice.
        release();
        setState("finishing");
        setLeft(seconds);
        try {
          const file = await recording(parts, r.mimeType, Date.now() - began);
          if (!file.size) throw new Error();
          if (active.current) setClip(file);
        } catch {
          if (active.current) setProblem("No recording was saved. Please try again.");
        } finally {
          if (active.current) setState("off");
        }
      };
      recorder.current = r;
      r.start(1000);
      setState("rec");
    } catch {
      release();
      setState("off");
      setProblem("This browser could not record. Try another browser or use a file you already have.");
    }
  };
  if (clip) return <LocalReview clip={clip} video={video} onDone={onDone} onDiscard={() => setClip(null)} />;
  if (state === "finishing") return <p role="status">Preparing your recording on this device…</p>;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {video && (
        <div className={`cam ${back ? "" : "mirror"}`} hidden={state === "off"}>
          <video ref={view} poster={BLANK} autoPlay muted playsInline aria-label="Your camera" />
          {state === "rec" && <span className="rec"><span aria-hidden="true">●</span> {left} s left</span>}
        </div>
      )}
      {problem && <p className="bad" role="alert">{problem}</p>}
      <div className="acts">
        {state === "rec" ? (
          <button className="btn warm" onClick={() => recorder.current?.stop()}>Stop and preview{video ? "" : ` (${left} s left)`}</button>
        ) : video && state === "off" ? (
          <button className="btn main" disabled={opening} onClick={open}><Icon name="camera" /> Open the camera</button>
        ) : (
          <button className="btn main" disabled={opening} onClick={start}><Icon name={video ? "camera" : "mic"} /> {label}</button>
        )}
      </div>
    </div>
  );
}

/** Only the explicit upload action passes the clip to the reading service. */
export function LocalReview({ clip, video, selected, onDone, onDiscard }: {
  clip: Blob; video: boolean; selected?: boolean; onDone: (file: Blob) => void; onDiscard: () => void;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(clip);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [clip]);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <p role="status">This clip is still on your device. Nothing has been uploaded.</p>
      {url && (video
        ? <video style={{ width: "100%", maxHeight: "55svh" }} aria-label="Review your recording" src={url} controls playsInline />
        : <audio style={{ width: "100%" }} aria-label="Review your recording" src={url} controls />)}
      <p className="note">Uploading sends this clip to Sign-Speak. {selected ? "Removing it here leaves the original file unchanged." : "Discard it to start over."}</p>
      <div className="acts">
        <button className="btn main" onClick={() => onDone(clip)}>{selected ? "Upload selected video" : "Upload for review"}</button>
        <button className="btn" onClick={onDiscard}>{selected ? "Remove video" : "Discard recording"}</button>
      </div>
    </div>
  );
}
