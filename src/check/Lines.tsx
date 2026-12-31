import { useEffect, useRef, useState } from "react";
import type { Kind, Line, Way } from "../../shared/types";
import { sendCorrection, speak, toAsl } from "../api";
import { decisionLabel, type Decision } from "./review";
import { Avatar } from "./Avatar";
import { Icon, Join } from "../ui";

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
  remove?: () => void;
  decision?: Decision;
  decide: (d?: Decision) => void;
};

export function CheckLine({ line, way, canPlay, onPlay, onFix, onCard, decision, decide, remove }: Props) {
  const [state, setState] = useState<"open" | "signed" | "voiced">("open");
  const [fix, setFix] = useState("");
  const wrong = (side: "signed" | "voiced") => { setShare(false); setFix(line[side]); setState(side); };
  const asl = way === "to-asl";
  const [share, setShare] = useState(false);
  const [avatar, setAvatar] = useState<{ busy?: boolean; url?: string; error?: string }>({});
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (state === "signed" || state === "voiced") input.current?.focus(); }, [state]);

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (remove) heading.current?.focus(); }, []);
  const sign = () => {
    setAvatar({ busy: true });
    toAsl(line.voiced).then((url) => setAvatar({ url }), (e: Error) => setAvatar({ error: e.message }));
  };
  return (
    <li className={decision ? "line reviewed" : "line check"}>
      <h2 ref={heading} tabIndex={-1}><Icon name={decision ? "check" : "alert"} /> {decision ? decisionLabel(decision, way) : remove ? "Your question · No automatic alert" : why(line, way)}</h2>
      <Pair line={line} way={way} />
      <div className="acts">
        {state === "open" && <button className="btn main" onClick={onCard}><Icon name="card" /> {asl ? "Ask again" : "I signed this. Correct it"}</button>}
        {line.voiced && !avatar.url && (
          <button className="btn" onClick={sign} disabled={avatar.busy}><Icon name="hands" /> {avatar.busy ? "Signing it, about 20 seconds" : asl ? "See it in ASL" : "See the voiced words in ASL"}</button>
        )}
        {canPlay && <button className="btn" onClick={onPlay}><Icon name="play" /> Replay this moment</button>}
      </div>
      {avatar.error && <p className="bad" role="alert">{avatar.error}</p>}
      {avatar.url && <Avatar url={avatar.url} text={line.voiced} />}
      {typeof decision === "object" && <p><strong>Reply I confirmed</strong><br />{decision.reply}</p>}
      <div className="decide" role="group" aria-label="You decide">
        {state === "open" && <div className="acts">
          {decision ? <button className="btn small" onClick={() => decide()}>Undo decision</button> : <>
            <button className="btn small" onClick={() => decide("fine")}><Icon name="check" /> {asl ? "I saw it" : "The voicing is fine"}</button>
            {remove && <button className="btn small" onClick={remove}>Remove my question</button>}
            <button className="btn small" onClick={() => decide("clarified")}>We cleared it up</button>
          </>}
        </div>}
        {state !== "signed" && state !== "voiced" ? (
          <details className="more">
            <summary>Fix our reading</summary>
            <div className="acts">
              <button className="btn quiet" onClick={() => wrong("signed")}><Icon name="edit" /> You misread {asl ? "the signing" : "me"}</button>
              <button className="btn quiet" onClick={() => wrong("voiced")}><Icon name="edit" /> You misheard {asl ? "the speech" : "them"}</button>
            </div>
          </details>
        ) : (
          <form className="field" onSubmit={(e) => {
            e.preventDefault();
            if (!fix.trim()) return;
            if (share && state === "signed" && line.signedId) void sendCorrection(line.signedId, fix.trim()).catch(() => {});
            onFix(state, fix.trim());
          }}>
            <label htmlFor={`fix-${line.id}`}>{state === "signed" ? (asl ? "What was signed?" : "What did you sign?") : (asl ? "What was said aloud?" : "What did the interpreter say? Ask them, or let them type it.")}</label>
            <textarea id={`fix-${line.id}`} ref={input} rows={2} maxLength={400} value={fix} onChange={(e) => setFix(e.target.value)} />
            {state === "signed" && line.signedId && !line.signedId.startsWith("fix-") && (line.signedIds?.length ?? 1) === 1 && <label className="tick"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /><span>Send this correction to Sign-Speak so it reads signing better. <span className="dim">Optional. They get your corrected sentence.</span></span></label>}
            <div className="acts"><button className="btn main">Check again</button><button type="button" className="btn quiet" onClick={() => setState("open")}>Cancel</button></div>
          </form>
        )}
      </div>
    </li>
  );
}

/** A full-screen card to turn towards the room, with a voice for people who are not looking. */
export function RoomCard({ text, title = "A correction from the person who is signing:", onClose, onConfirm, onEnd, localOnly }: {
  text: string; title?: string; onClose: () => void;
  onConfirm?: (reply: string, question: string) => void;
  localOnly?: boolean;
  onEnd?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<"show" | "reply" | "review">("show");
  const [reply, setReply] = useState("");
  const heading = useRef<HTMLParagraphElement>(null);
  const [words, setWords] = useState(text);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const playing = useRef<HTMLAudioElement | null>(null);
  const stop = () => {
    const audio = playing.current;
    if (audio) {
      audio.pause();
      URL.revokeObjectURL(audio.src);
      playing.current = null;
    }
  };
  useEffect(() => {
    ref.current?.showModal();
    return stop;
  }, []);
  useEffect(() => {
    if (step !== "show") { heading.current?.focus(); return; }
    // The dialog would focus the text, and a phone would cover half of the card with its keyboard.
    if (localOnly && !text) { ref.current?.querySelector("textarea")?.focus(); return; }
    ref.current?.querySelector("button")?.focus();
  }, [step]);
  const say = async () => {
    setBusy(true);
    setStatus("Getting the voice…");
    try {
      const blob = await speak(words);
      if (!ref.current?.open) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      playing.current = audio;
      audio.onplay = () => setStatus("Speaking now");
      audio.onended = () => { setStatus("Said out loud"); stop(); setBusy(false); };
      audio.onerror = () => { stop(); setBusy(false); setStatus("The voice did not play."); };
      await audio.play();
    } catch (e) {
      stop();
      setBusy(false);
      setStatus(e instanceof Error ? e.message : "The voice did not play.");
    }
  };
  return (
    <dialog ref={ref} onClose={onClose} aria-label="Card to show the room">
      <div className="card">
        {step === "show" ? <>
        <div><p>{title}</p>{onEnd && <p>Live recording continues while this card is open.</p>}</div>
        <textarea aria-label="The words on the card. You can change them." autoComplete="off" spellCheck={false} value={words} maxLength={600} readOnly={busy} onChange={(e) => { setWords(e.target.value); setStatus(""); }} />
        <div className="row">
          {!localOnly && <button className="btn main" onClick={say} disabled={busy || !words.trim()}><Icon name="voice" /> Say it out loud</button>}
          {onConfirm && <button className="btn" disabled={busy || !words.trim()} onClick={() => setStep("reply")}>Type a reply here</button>}
          <button className="btn" onClick={() => ref.current?.close()}>Close</button>
          {onEnd && <button className="btn" onClick={onEnd}>End session</button>}
          <p role="status">{status}</p>
          {!localOnly && <small>Speaking sends the card text to Sign-Speak.</small>}
        </div>
        </> : step === "reply" ? <>
          <div>
            <p ref={heading} tabIndex={-1}><strong>For the person replying</strong></p>
            <p>{words}</p>
            <label htmlFor="room-reply">Type the detail in your own words. Then give the screen back to the signer.</label>
          </div>
          <textarea id="room-reply" maxLength={400} value={reply} autoComplete="off" spellCheck={false}
            onChange={e => setReply(e.target.value)} />
          <div className="row">
            <button className="btn main" disabled={!reply.trim()} onClick={() => setStep("review")}>Show reply to signer</button>
            <button className="btn" onClick={() => { setReply(""); setStep("show"); }}>Cancel reply</button>
            <small>The app keeps your reply on this device. {!localOnly && "The signer can save it separately."}</small>
          </div>
        </> : <>
          <div>
            <p ref={heading} tabIndex={-1}><strong>For the signer · Did this answer your question?</strong></p>
            <p>{words}</p>
          </div>
          <p className="answer">{reply.trim()}</p>
          <div className="row">
            <button className="btn main" onClick={() => { onConfirm?.(reply.trim(), words.trim()); ref.current?.close(); }}>I confirm this reply</button>
            <button className="btn" onClick={() => setStep("reply")}>Ask for a change</button>
            <button className="btn" onClick={() => ref.current?.close()}>Discard reply</button>
            <small>Only confirm if you’re sure. {localOnly ? "Clear the reply when you are done." : "This keeps the reply with your review until you leave."}</small>
          </div>
        </>}
      </div>
    </dialog>
  );
}
