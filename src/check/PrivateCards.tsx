import { useEffect, useRef, useState } from "react";
import { RoomCard } from "./Lines";

const requests = [
  ["Pause", "Please pause. I need time to catch up before we move on."],
  ["Repeat in ASL", "Please repeat the last point in ASL."],
  ["Write the details", "Please write the exact date, time or amount here."],
  ["One speaker", "Please speak one at a time so the interpreter can keep up."],
  ["Request an interpreter", "I need a qualified ASL interpreter before we continue."],
  ["Stop recording", "I do not agree to be recorded. Please stop recording."],
  ["Write my own", ""],
] as const;

export function PrivateCards() {
  const [card, setCard] = useState<string | null>(null);
  const [answer, setAnswer] = useState<{ question: string; reply: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [answer]);
  return (
    <section className="panel narrow private-cards">
      <h2 tabIndex={-1} ref={heading}>{answer ? "Reply I confirmed" : "Ask without recording"}</h2>
      {answer ? <>
        <p>{answer.question}</p>
        <p className="lead">{answer.reply}</p>
        <button className="btn main" onClick={() => setAnswer(null)}>Clear both and start over</button>
      </> : <>
        <p>Pick a request. Edit it, show the screen and let the other person type back. These cards use no camera, microphone or AI.</p>
        <div className="row">
          {requests.map(([label, words]) => <button key={label} className="btn" onClick={() => setCard(words)}>{label}</button>)}
        </div>
        <p className="note">A card asks the room to act. It cannot stop another device or book an interpreter.</p>
      </>}
      <p className="note">The app keeps these words on this screen only. Clear them before handing your device to someone else.</p>
      {card !== null && <RoomCard text={card} title="My request" localOnly onClose={() => setCard(null)}
        onConfirm={(reply, question) => setAnswer({ question, reply })} />}
    </section>
  );
}
