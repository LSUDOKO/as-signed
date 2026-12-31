import { replyText, saveText } from "./save";
import { useEffect, useState } from "react";
import type { Way } from "../../shared/types";
import { Icon } from "../ui";
import { askFor, questions as questionText } from "./review";
import { Pair, RoomCard } from "./Lines";
import { Replay } from "./Replay";
import { confirmedReplies, momentTitle, type Moment } from "./moments";

/** Reuse the session's own alerts and video. No second recognition or comparison. */
export function Recap({ moments, file, way, beforeReplay, practice, onResolve }: { onResolve?: (moment: Moment, reply?: string) => void; beforeReplay?: () => void; practice?: boolean; moments: Moment[]; file: Blob | string | null; way: Way }) {
  const [selected, select] = useState<Moment | null>(null);
  const [question, setQuestion] = useState<Moment | null>(null);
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
  const questions = moments.flatMap(m => m.kind === "question" ? [m.line] : []);
  const replies = confirmedReplies(moments);
  const marksOnly = moments.every((m) => m.kind === "bookmark");
  return (
    <details className="more recap" open={inResult || moments.some(m => m.kind === "question" || m.kind === "resolved") || undefined}>
      <summary>{inResult && marksOnly ? "Your bookmarks" : alertsOnly ? "Review live alerts on this device" : "Review moments on this device"} ({moments.length})</summary>
      <p className="note">{inResult ? "Your marks stay here until you leave this review." : "No new upload. Replay times are approximate. We may have missed or misread something."}</p>
      {!!questions.length && <p role="status">{questions.length} open {questions.length === 1 ? "question" : "questions"} from live mode. A new reading cannot settle these for you.</p>}
      <ol className="lines">
        {moments.map((moment, i) => (
          <li className="line" key={i}>
            <strong>{momentTitle(moment)}</strong>
            {moment.line && <Pair line={moment.line} way={way} />}
            {moment.kind === "alert" && onResolve && <div><button className="btn small" onClick={() => onResolve(moment)}>Keep as a question</button></div>}
            {moment.kind === "resolved" && moment.reply && <p><strong>Reply I confirmed</strong><br />{moment.reply}</p>}
            {moment.kind === "resolved" && onResolve && <div><button className="btn small" onClick={() => onResolve(moment)}>{moment.reply ? "Clear reply and reopen question" : "Reopen question"}</button></div>}
            {moment.kind === "question" && <div className="row"><button className="btn small" onClick={() => {
              beforeReplay?.();
              setQuestion(moment);
            }}>Show my question</button>
              {onResolve && <button className="btn small" onClick={() => onResolve(moment)}>We cleared it up</button>}
            </div>}
            {moment.kind === "gap" && <p>Live checking paused. Check the original signing or ask for a repeat.</p>}
            {url && <div><button className="btn small" onClick={() => { beforeReplay?.(); select(moment); }}><Icon name="play" /> Replay {moment.kind === "gap" ? "interruption" : moment.kind === "resolved" ? "answered question" : moment.kind} {i + 1}</button></div>}
          </li>
        ))}
      </ol>
      {!inResult && !!(questions.length + replies.length) && <>
        <div className="row">
          {!!questions.length && <button className="btn" onClick={() => saveText("questions", questionText(questions, way))}>Save open questions only</button>}
          {!!replies.length && <button className="btn" onClick={() => saveText("replies", replyText(replies))}>Save confirmed replies only</button>}
        </div>
        <p className="note">Saved words can be private. Discarding this recording also clears your review here, but leaves any files you saved.</p>
      </>}
      {question?.line && <RoomCard text={way === "to-asl" ? askFor(question.line) : `Could we check what was voiced for “${question.line.signed}”?`}
        title="I’m not sure about this detail." onClose={() => setQuestion(null)}
        onConfirm={onResolve && (reply => onResolve(question, reply))} />}
      {selected && <Replay {...selected} label={momentTitle(selected)} practice={practice} way={way} src={url} onClose={() => select(null)} />}
    </details>
  );
}
