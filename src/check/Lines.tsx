import { useEffect, useRef, useState } from "react";
import type { Kind, Line, Way } from "../../shared/types";
import { sendCorrection, speak, toAsl } from "../api";
import { BLANK, Icon, Join } from "../ui";

const WHY: Record<Exclude<Kind, "same">, string> = {
  number: "A number, day or time is different",
  opposite: "These may say opposite things",
  condition: "A condition may be missing",
  thing: "A name, person or thing is different",
  missing: "This may not have been said",
};
const WHY_ASL: Record<Exclude<Kind, "same">, string> = {
  number: "This number or day was said aloud. We did not see it signed",
  opposite: "These may say opposite things",
  condition: "A condition was said aloud. We did not see it signed",
  thing: "A name, person or thing is different",
  missing: "This was said aloud. We did not see it signed",
};
export const why = (l: Line, way: Way = "to-voice") => way === "to-asl" ? (l.kind === "same" ? "" : WHY_ASL[l.kind]) : (l.kind === "missing" && l.voiced ? "This may have been said differently" : l.kind === "same" ? "" : WHY[l.kind]);

const Marked = ({ text, mark }: { text: string; mark: string }) => {
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<mark>{mark}</mark>{text.slice(at + mark.length)}</>;
};

/** The source is on the left: what you signed, or what was said aloud to you. */
export const Pair = ({ line, way = "to-voice" }: { line: Line; way?: Way }) => {
  const side = (which: "signed" | "voiced", name: string) => (
    <p className={which === "signed" ? "sg" : "vo"}>
      <small>{name}</small>
      {line[which] ? <Marked text={line[which]} mark={line.kind === "same" ? "" : line[`${which}Key`]} /> : <span className="none">Nothing we could match</span>}
    </p>
  );
  const sides = way === "to-asl"
    ? [side("voiced", "Said aloud (as we heard it)"), side("signed", "Signed to you (as we read it)")]
    : [side("signed", "You signed (as we read it)"), side("voiced", "Voiced (as we heard it)")];
  return <div className="pair">{sides[0]}<Join apart={line.kind !== "same" || !!line.quiet} />{sides[1]}</div>;
};

type Props = {
  line: Line;
  way: Way;
  canPlay: boolean;
  onPlay: () => void;
  /** Someone in the room says we got one side wrong. */
  onFix: (side: "signed" | "voiced", text: string) => void;
  onCard: () => void;
};

export function CheckLine({ line, way, canPlay, onPlay, onFix, onCard }: Props) {
  const [state, setState] = useState<"open" | "fine" | "carded" | "signed" | "voiced">("open");
  const [fix, setFix] = useState("");
  const wrong = (side: "signed" | "voiced") => { setFix(line[side]); setState(side); };
  const asl = way === "to-asl";
  const [share, setShare] = useState(false);
  const [avatar, setAvatar] = useState<{ busy?: boolean; url?: string; error?: string }>({});
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (state === "signed" || state === "voiced") input.current?.focus(); }, [state]);

  const sign = () => {
    setAvatar({ busy: true });
    toAsl(line.voiced).then((url) => setAvatar({ url }), (e: Error) => setAvatar({ error: e.message }));
  };
  return (
    <li className="line check">
      <h2><Icon name="alert" /> {why(line, way)}</h2>
      <Pair line={line} way={way} />
      <div className="acts">
        {state === "open" && <button className="btn main" onClick={() => { setState("carded"); onCard(); }}><Icon name="card" /> {asl ? "Ask again" : "I signed this. Correct it"}</button>}
        {line.voiced && !avatar.url && (
          <button className="btn" onClick={sign} disabled={avatar.busy}><Icon name="hands" /> {avatar.busy ? "Signing it, about 20 seconds" : asl ? "See it in ASL" : "See the voiced words in ASL"}</button>
        )}
        {state === "open" && <button className="btn" onClick={() => setState("fine")}><Icon name="check" /> {asl ? "I saw it" : "The voicing is fine"}</button>}
      </div>
      {avatar.error && <p className="bad" role="alert">{avatar.error}</p>}
      {avatar.url && (
        <div className="avatar">
          <video src={avatar.url} poster={BLANK} autoPlay loop muted playsInline controls aria-label={`An avatar signs: ${line.voiced}`} />
          <p className="dim">An avatar signs the English that was {asl ? "said aloud" : "voiced"}: “{line.voiced}”</p>
        </div>
      )}
      <div className="decide" role="group" aria-label="You decide">
        {state === "fine" && <p className="done" role="status"><Icon name="check" /> {asl ? "You saw this one." : "You said the voicing is fine."}</p>}
        {state === "carded" && <p className="done" role="status"><Icon name="card" /> {asl ? "You asked for this again." : "You corrected this line."}</p>}
        {state !== "signed" && state !== "voiced" ? (
          <details className="more">
            <summary>Watch it, or tell us we got it wrong</summary>
            <div className="acts">
              {canPlay && <button className="btn quiet" onClick={onPlay}><Icon name="play" /> Watch {asl ? "the signing" : "what I signed"}</button>}
              <button className="btn quiet" onClick={() => wrong("signed")}><Icon name="edit" /> You misread {asl ? "the signing" : "me"}</button>
              <button className="btn quiet" onClick={() => wrong("voiced")}><Icon name="edit" /> You misheard {asl ? "the speech" : "them"}</button>
            </div>
          </details>
        ) : (
          <form className="field" onSubmit={(e) => {
            e.preventDefault();
            if (!fix.trim()) return;
            if (share && state === "signed") void sendCorrection(line.signedId, fix.trim()).catch(() => {});
            onFix(state, fix.trim());
          }}>
            <label htmlFor={`fix-${line.id}`}>{state === "signed" ? (asl ? "What was signed?" : "What did you sign?") : (asl ? "What was said aloud?" : "What did the interpreter say? Ask them, or let them type it.")}</label>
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
export function RoomCard({ text, title = "A correction from the person who is signing:", onClose }: { text: string; title?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [words, setWords] = useState(text);
  const [status, setStatus] = useState("");
  useEffect(() => {
    ref.current?.showModal();
    // The dialog would focus the text, and a phone would cover half of the card with its keyboard.
    ref.current?.querySelector("button")?.focus();
  }, []);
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
    <dialog ref={ref} onClose={onClose} aria-label="Card to show the room">
      <div className="card">
        <p>{title}</p>
        <textarea aria-label="The words on the card. You can change them." value={words} maxLength={600} onChange={(e) => setWords(e.target.value)} />
        <div className="row">
          <button className="btn main" onClick={say} disabled={!words.trim()}><Icon name="voice" /> Say it out loud</button>
          <button className="btn" onClick={() => ref.current?.close()}>Close</button>
          <p role="status">{status}</p>
        </div>
      </div>
    </dialog>
  );
}
