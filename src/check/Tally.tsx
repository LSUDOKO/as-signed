import { useState } from "react";
import type { Way } from "../../shared/types";
import { clock, momentTitle, tally, tallyText, type Mark, type Moment } from "./moments";
import { saveText } from "./save";

const ANSWERS = [["right", "Right: that detail was missing or changed"], ["wrong", "Wrong: nothing was missing or changed"], ["unsure", "I’m not sure"]] as const;

/** The person who was there says whether each flag was right. It keeps counts only, on this device. */
export function Tally({ moments, seconds, way }: { moments: Moment[]; seconds: number; way: Way }) {
  // The list keeps its order when a question is resolved, so a flag's place identifies it.
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [missed, setMissed] = useState("");
  const [signer, setSigner] = useState("not stated");
  const flags = moments.flatMap((m, i) => (m.line ? [{ m, i }] : []));
  const invalid = missed !== "" && !/^\d{1,2}$/.test(missed);
  const counts = tally(flags.map(({ i }) => marks[i]), invalid || missed === "" ? null : Number(missed));
  const set = (i: number, mark: Mark) => setMarks((all) => ({ ...all, [i]: mark }));
  return (
    <details className="more recap tally">
      <summary>Were we right? Check this session</summary>
      <p className="note">Your answers stay on this device until you leave this page. If you can, check the replay with someone who knows both languages.</p>
      {flags.map(({ m, i }) => (
        <fieldset key={i}>
          <legend>{momentTitle(m)}: {way === "to-asl" ? "said" : "signed"} “{way === "to-asl" ? m.line!.voiced : m.line!.signed}”</legend>
          {ANSWERS.map(([answer, label]) => (
            <label key={answer}><input type="radio" name={`flag-${i}`} checked={marks[i]?.answer === answer} onChange={() => set(i, { answer })} /> {label}</label>
          ))}
          {marks[i]?.answer === "right" && <label className="field">
            Could you ask before the topic changed?
            <select value={String(marks[i]?.inTime ?? "")} onChange={(e) => set(i, {
              answer: "right", inTime: e.target.value === "" ? undefined : e.target.value === "true",
            })}>
              <option value="">Not checked</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </label>}
        </fieldset>
      ))}
      <label className="field">Details we missed, if you checked
        <input type="text" inputMode="numeric" value={missed} placeholder="Not checked"
          aria-invalid={invalid} aria-describedby={invalid ? "missed-error" : undefined}
          onChange={(e) => setMissed(e.target.value)} />
      </label>
      {invalid && <p id="missed-error" role="alert">Enter a whole number from 0 to 99, or leave it blank if you did not check.</p>}
      <label className="field">Who signed?
        <select value={signer} onChange={(e) => setSigner(e.target.value)}>
          <option value="not stated">Choose</option><option value="a person">A person</option><option value="an avatar">An avatar</option>
        </select>
      </label>
      <p role="status">Right {counts.right}. Wrong {counts.wrong}. Not sure {counts.unsure}. Not checked {counts.open}. Missed: {counts.missed ?? "not checked"}.</p>
      <button className="btn" disabled={invalid} onClick={() => saveText("counts", tallyText(counts, clock(seconds), way, signer))}>Save counts only</button>
      <p className="note">The file has no words from the conversation. One session is not an accuracy rate.</p>
    </details>
  );
}
