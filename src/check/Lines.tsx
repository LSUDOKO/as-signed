import { useEffect, useRef, useState } from "react";
import type { Kind, Line } from "../../shared/types";
import { sendCorrection, speak, toAsl } from "../api";
import { Icon, Join } from "../ui";

const WHY: Record<Exclude<Kind, "same">, string> = {
  number: "A number, day or time is different",
  opposite: "These may say opposite things",
  condition: "A condition may be missing",
  thing: "A name, person or thing is different",
  missing: "This may not have been said",
};
export const why = (l: Line) => (l.kind === "missing" && l.voiced ? "This may have been said differently" : l.kind === "same" ? "" : WHY[l.kind]);

const Marked = ({ text, mark }: { text: string; mark: string }) => {
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<mark>{mark}</mark>{text.slice(at + mark.length)}</>;
};

export const Pair = ({ line }: { line: Line }) => (
  <div className="pair">
    <p className="sg"><small className="c-signed">You signed (as we read it)</small><Marked text={line.signed} mark={line.kind === "same" ? "" : line.signedKey} /></p>
    <Join apart={line.kind !== "same"} />
    <p className="vo">
      <small className="c-voiced">Voiced (as we heard it)</small>
      {line.voiced ? <Marked text={line.voiced} mark={line.kind === "same" ? "" : line.voicedKey} /> : <span className="none">Nothing we could match</span>}
    </p>
  </div>
);

type Props = {
  line: Line;
  canPlay: boolean;
  onPlay: () => void;
  /** Someone in the room says we got one side wrong. */
  onFix: (side: "signed" | "voiced", text: string) => void;
  onCard: () => void;
};

export function CheckLine({ line, canPlay, onPlay, onFix, onCard }: Props) {
  const [state, setState] = useState<"open" | "fine" | "carded" | "signed" | "voiced">("open");
  const [fix, setFix] = useState("");
  const wrong = (side: "signed" | "voiced") => { setFix(line[side]); setState(side); };
  const [share, setShare] = useState(false);
  const [avatar, setAvatar] = useState<{ busy?: boolean; url?: string; error?: string }>({});
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (state === "signed" || state === "voiced") input.current?.focus(); }, [state]);

  const sign = () => {
    setAvatar({ busy: true });
    toAsl(line.voiced).then((url) => setAvatar({ url }), (e: Error) => setAvatar({ error: e.message }));
  };
  return (
    <li className="line check glass">
      <h2><Icon name="alert" /> {why(line)}</h2>
      <Pair line={line} />
      <div className="acts">
        {canPlay && <button className="btn" onClick={onPlay}><Icon name="play" /> Watch what I signed</button>}
        {line.voiced && !avatar.url && (
          <button className="btn" onClick={sign} disabled={avatar.busy}><Icon name="hands" /> {avatar.busy ? "Signing it, about 20 seconds" : "See the voiced words in ASL"}</button>
        )}
      </div>
      {avatar.error && <p className="bad" role="alert">{avatar.error}</p>}
      {avatar.url && (
        <div className="avatar">
          <video src={avatar.url} autoPlay loop muted playsInline controls aria-label={`An avatar signs: ${line.voiced}`} />
          <p className="dim">An avatar signs the English that was voiced: “{line.voiced}”</p>
        </div>
      )}
      <div className="decide" role="group" aria-label="You decide">
        {state === "fine" && <p className="done" role="status"><Icon name="check" /> You said the voicing is fine.</p>}
        {state === "carded" && <p className="done" role="status"><Icon name="card" /> You corrected this line.</p>}
        {state !== "signed" && state !== "voiced" ? (
          <div className="acts">
            <button className="btn warm" onClick={() => { setState("carded"); onCard(); }}><Icon name="card" /> I signed this. Correct it</button>
            <button className="btn" onClick={() => setState("fine")}><Icon name="check" /> The voicing is fine</button>
            <button className="btn quiet" onClick={() => wrong("signed")}><Icon name="edit" /> You misread me</button>
            <button className="btn quiet" onClick={() => wrong("voiced")}><Icon name="edit" /> You misheard them</button>
          </div>
        ) : (
          <form className="field" onSubmit={(e) => {
            e.preventDefault();
            if (!fix.trim()) return;
            if (share && state === "signed") void sendCorrection(line.signedId, fix.trim()).catch(() => {});
            onFix(state, fix.trim());
          }}>
            <label htmlFor={`fix-${line.id}`}>{state === "signed" ? "What did you sign?" : "What did the interpreter say? Ask them, or let them type it."}</label>
            <textarea id={`fix-${line.id}`} ref={input} rows={2} maxLength={400} value={fix} onChange={(e) => setFix(e.target.value)} />
            {state === "signed" && <label className="tick"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /><span>Send this correction to Sign-Speak so it reads signing better. <span className="dim">Optional. They get your corrected sentence.</span></span></label>}
            <div className="acts"><button className="btn main">Check again</button><button type="button" className="btn quiet" onClick={() => setState("open")}>Cancel</button></div>
          </form>
        )}
      </div>
    </li>
  );
}

/** A full-screen card to turn towards the room, with a voice for people who are not looking. */
export function RoomCard({ text, onClose }: { text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [words, setWords] = useState(text);
  const [status, setStatus] = useState("");
  useEffect(() => { ref.current?.showModal(); }, []);
  const say = async () => {
    setStatus("Getting the voice…");
    try {
      const url = URL.createObjectURL(await speak(words));
      const audio = new Audio(url);
      audio.onplay = () => setStatus("Speaking now");
      audio.onended = () => { setStatus("Said out loud"); URL.revokeObjectURL(url); };
      await audio.play();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "The voice did not play.");
    }
  };
  return (
    <dialog ref={ref} onClose={onClose} aria-label="Correction card">
      <div className="card">
        <p style={{ fontSize: "1.2rem" }}>A correction from the person who is signing:</p>
        <textarea aria-label="The correction. You can change it." value={words} maxLength={600} onChange={(e) => setWords(e.target.value)} />
        <div className="row" style={{ justifyContent: "flex-start", alignItems: "center" }}>
          <button className="btn main" onClick={say} disabled={!words.trim()}><Icon name="voice" /> Say it out loud</button>
          <button className="btn" onClick={() => ref.current?.close()}>Close</button>
          <p role="status">{status}</p>
        </div>
      </div>
    </dialog>
  );
}
