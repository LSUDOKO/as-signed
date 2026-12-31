import { useEffect, useRef, useState } from "react";
import type { Line, Way } from "../../shared/types";
import { Icon } from "../ui";
import { Pair } from "./Lines";

/** Local playback only. Keep both readings outside the picture so hands stay visible. */
export function Replay({ src, label, line, way, start, end, practice, onClose }: {
  src: string; practice?: boolean; line?: Line; label?: string; way: Way; start: number; end: number; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const play = () => {
    const v = video.current!;
    v.currentTime = start;
    v.playbackRate = slow ? 0.65 : 1;
    void v.play().catch(() => setError("Press play on the video to try again."));
  };
  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector("button")?.focus();
  }, []);
  return (
    <dialog ref={dialog} className="ask replay" aria-label="Replay this moment" onClose={onClose}>
      <div className="panel">
        <div className="row">
          <button className="btn small" onClick={play}><Icon name="play" /> Replay</button>
          <button className="btn small" aria-pressed={slow} onClick={() => {
            video.current!.playbackRate = slow ? 1 : 0.65;
            setSlow(!slow);
          }}>Slow motion {slow ? "on" : "off"}</button>
          <button className="btn small" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <video ref={video} src={src} aria-label="Original video" playsInline controls muted preload="auto"
          onLoadedMetadata={play} onPlay={() => setError("")}
          onError={() => setError("This browser could not open the video.")}
          onTimeUpdate={({ currentTarget: v }) => { if (v.currentTime >= end) v.pause(); }} />
        {error && <p role="alert">{error}</p>}
        {practice && <p className="note">If you turn sound on, you’ll hear the original sample audio.</p>}
        {line ? <Pair line={line} way={way} /> : <p>{label}</p>}
      </div>
    </dialog>
  );
}
