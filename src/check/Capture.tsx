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
  const [opening, setOpening] = useState(false);
  const [state, setState] = useState<"off" | "ready" | "rec">("off");
  const [left, setLeft] = useState(seconds);
  const [problem, setProblem] = useState("");
  const release = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (view.current) view.current.srcObject = null;
  };
  // Leaving the page or taking back consent throws the recording away. Stopping the camera alone would still send it.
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
        release();
        setState("off");
        setLeft(seconds);
        const file = await recording(parts, r.mimeType, Date.now() - began);
        if (active.current) onDone(file);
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
          <button className="btn warm" onClick={() => recorder.current?.stop()}>Stop and check{video ? "" : ` (${left} s left)`}</button>
        ) : video && state === "off" ? (
          <button className="btn main" disabled={opening} onClick={open}><Icon name="camera" /> Open the camera</button>
        ) : (
          <button className="btn main" disabled={opening} onClick={start}><Icon name={video ? "camera" : "mic"} /> {label}</button>
        )}
      </div>
    </div>
  );
}
