import { useState } from "react";
import type { Seg } from "../../shared/types";
import { compareSides, read, SCENES, type Sample, type Scene, type Session, type Side } from "../api";
import { Icon } from "../ui";
import { Capture } from "./Capture";

const typed = (text: string): Side => ({
  status: "completed", model: "typed", confidence: null, error: null,
  segments: text.split(/(?<=[.!?])\s+|\n+/).map((t) => t.trim()).filter(Boolean).map((t, i): Seg => ({ id: `t${i}`, start: 0, end: 0, text: t })),
});

/** One person can try everything: a sample signer signs, and you are the interpreter. */
export function Interpret({ sample, run }: { sample: Sample; run: (work: () => Promise<Session>, label: string) => void }) {
  const [words, setWords] = useState("");
  const done = (voiced: Side, compared: Session["compared"]): Session => ({
    title: `${sample.title}, voiced by you`, video: `/samples/${sample.id}.mp4`, avatar: true, scene: sample.id, signed: sample.signed, voiced, compared,
  });
  const check = async (voiced: Side) => done(voiced, await compareSides(sample.signed.segments, voiced.segments));
  return (
    <>
      <header>
        <h1>You be the interpreter</h1>
        <p className="dim">Watch the signer. Say or type their words in English, your way. Then change one fact, and see if we find it: a number, a day, a name, a medicine, a yes or no, or leave a sentence out.</p>
      </header>
      <div className="session">
        <div className="stage">
          <video src={`/samples/${sample.id}.mp4`} poster={`/samples/${sample.id}.webp`} controls muted playsInline aria-label={`An avatar signs: ${sample.script.join(" ")}`} />
          <p className="note">The signer is an avatar made with Sign-Speak, not a person. IRIS 5 read the signing.</p>
          <details>
            <summary className="btn quiet">I do not know ASL. Show me the script</summary>
            <ol style={{ display: "grid", gap: 8, paddingLeft: 22 }}>{sample.script.map((s) => <li key={s}>{s}</li>)}</ol>
          </details>
        </div>
        <div className="glass panel">
          <h2 style={{ fontSize: "1.5rem" }}>Say it</h2>
          <Capture video={false} audio seconds={60} label="Record my voice" onDone={(file) => run(async () => {
            const r = await read(file, "voiced", SCENES[sample.id as Scene]?.hint ?? "");
            if (!r.voiced?.segments.length) throw new Error("We did not hear any words. Speak closer to the microphone and try again.");
            return check(r.voiced);
          }, "Listening to your voice")} />
          <hr style={{ width: "100%", border: 0, borderTop: "1px solid var(--line)" }} />
          <form className="field" onSubmit={(e) => { e.preventDefault(); if (words.trim()) run(() => check(typed(words)), "Comparing by meaning"); }}>
            <label htmlFor="words" style={{ fontSize: "1.5rem", fontWeight: 600 }}>Or type it</label>
            <textarea id="words" rows={5} maxLength={1500} value={words} onChange={(e) => setWords(e.target.value)} placeholder="What would you say out loud?" />
            <div className="acts">
              <button type="button" className="btn quiet" onClick={() => setWords(sample.script.join(" "))}>Fill in the script</button>
              <button type="button" className="btn quiet" onClick={() => setWords(sample.voicing.join(" "))}>Fill in a changed version</button>
            </div>
            <div className="acts"><button className="btn main" disabled={!words.trim()}><Icon name="check" /> Check my voicing</button></div>
          </form>
        </div>
      </div>
    </>
  );
}
