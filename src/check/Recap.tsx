import { useEffect, useState } from "react";
import type { Line, Way } from "../../shared/types";
import { Icon } from "../ui";
import { Pair } from "./Lines";
import { Replay } from "./Replay";

export type Moment = { line: Line; start: number; end: number };

/** Reuse the session's own alerts and video. No second recognition or comparison. */
export function Recap({ moments, file, way }: { moments: Moment[]; file: Blob | null; way: Way }) {
  const [selected, select] = useState<Moment | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) return;
    const local = URL.createObjectURL(file);
    setUrl(local);
    return () => URL.revokeObjectURL(local);
  }, [file]);
  return (
    <details className="more recap">
      <summary>Review live alerts on this device ({moments.length})</summary>
      <p className="note">No new upload. These are the alerts you received, including ones you dismissed. Replay times are approximate. We may have missed or misread something.</p>
      <ol className="lines">
        {moments.map((moment, i) => (
          <li className="line" key={i}>
            <Pair line={moment.line} way={way} />
            {url && <div><button className="btn small" onClick={() => select(moment)}><Icon name="play" /> Replay alert {i + 1}</button></div>}
          </li>
        ))}
      </ol>
      {selected && <Replay {...selected} way={way} src={url} onClose={() => select(null)} />}
    </details>
  );
}
