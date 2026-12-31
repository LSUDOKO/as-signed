import { useRef, useState } from "react";
import { BLANK, Icon } from "../ui";

/** Keep the controls outside the picture, even in the floating window. */
export function Avatar({ url, text }: { url: string; text: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState(false);
  return <div className="avatar">
    <video ref={video} src={url} poster={BLANK} autoPlay muted playsInline controls onError={() => setFailed(true)}
      aria-label={`An avatar signs: ${text}`} />
    {failed ? <p role="alert">The avatar could not play. Please ask for a repeat.</p> : (
      <div className="acts">
        <button className="btn small" onClick={() => {
          const v = video.current!;
          v.currentTime = 0;
          void v.play().catch(() => setFailed(true));
        }}><Icon name="play" /> Replay signing</button>
        <button className="btn small" aria-pressed={slow} onClick={() => {
          video.current!.playbackRate = slow ? 1 : 0.65;
          setSlow(!slow);
        }}>Slow signing {slow ? "on" : "off"}</button>
      </div>
    )}
    <p className="dim">Avatar interpretation of “{text}”. It can be wrong.</p>
  </div>;
}
