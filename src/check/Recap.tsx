import { useEffect, useState } from "react";
import type { Way } from "../../shared/types";
import { Icon } from "../ui";
import { Pair } from "./Lines";
import { Replay } from "./Replay";
import { momentTitle, type Moment } from "./moments";

/** Reuse the session's own alerts and video. No second recognition or comparison. */
export function Recap({ moments, file, way, beforeReplay, practice }: { beforeReplay?: () => void; practice?: boolean; moments: Moment[]; file: Blob | string | null; way: Way }) {
  const [selected, select] = useState<Moment | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) return;
    if (typeof file === "string") { setUrl(file); return; }
    const local = URL.createObjectURL(file);
    setUrl(local);
    return () => URL.revokeObjectURL(local);
  }, [file]);
  if (!moments.length) return null;
  const alertsOnly = moments.every((m) => m.kind === "alert");
  const inResult = typeof file === "string";
  const marksOnly = moments.every((m) => m.kind === "bookmark");
  return (
    <details className="more recap" open={inResult || undefined}>
      <summary>{inResult && marksOnly ? "Your bookmarks" : alertsOnly ? "Review live alerts on this device" : "Review moments on this device"} ({moments.length})</summary>
      <p className="note">{inResult ? "Your marks stay here until you leave this review." : "No new upload. Replay times are approximate. We may have missed or misread something."}</p>
      <ol className="lines">
        {moments.map((moment, i) => (
          <li className="line" key={i}>
            <strong>{momentTitle(moment)}</strong>
            {moment.line && <Pair line={moment.line} way={way} />}
            {moment.kind === "gap" && <p>Live checking paused. Check the original signing or ask for a repeat.</p>}
            {url && <div><button className="btn small" onClick={() => { beforeReplay?.(); select(moment); }}><Icon name="play" /> Replay {moment.kind === "gap" ? "interruption" : moment.kind} {i + 1}</button></div>}
          </li>
        ))}
      </ol>
      {selected && <Replay {...selected} label={momentTitle(selected)} practice={practice} way={way} src={url} onClose={() => select(null)} />}
    </details>
  );
}
