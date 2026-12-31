import { PrivateCards } from "./PrivateCards";
import { useEffect, useMemo, useRef, useState } from "react";
import { joined } from "../../shared/compare";
import type { Compared, Line, Seg } from "../../shared/types";
import { compareSides, pointSegs, type Session } from "../api";
import { phone } from "../phone";
import { BLANK, Icon, InAsl } from "../ui";
import { askFor, decisionLabel, questions, replaceQuote, replayWindow, reviewKey, type Decision } from "./review";
import { Replay } from "./Replay";
import { CheckLine, Pair, RoomCard } from "./Lines";
import { bookmark, clock, toggleQuestion, type Moment } from "./moments";
import { Recap } from "./Recap";

function record(session: Session, lines: Line[], decisions: Map<string, Decision>, selected: Set<string>): string {
  const head = [`As Signed record`, session.title, new Date().toLocaleString(), "", "These readings may include edits and can be wrong. Review decisions are mine, not an assessment of the interpreter.", ""];
  const body = lines.map((l) => {
    const decision = decisions.get(reviewKey(l));
    const status = decision ? decisionLabel(decision, session.way) : selected.has(reviewKey(l)) ? "My question" : l.kind === "same" ? "No alert" : "Still to check";
    return `${status}\nSigned: ${l.signed || "(nothing matched)"}\nSpoken: ${l.voiced || "(nothing matched)"}\n`;
  });
  return [...head, ...body].join("\n");
}

export function Points({ points, voiced, live }: { points: string[]; voiced: Seg[]; live?: boolean }) {
  const [result, setResult] = useState<Compared | null>(null);
  const key = JSON.stringify([voiced, points]);
  useEffect(() => {
    setResult(null);
    if (!points.length || !voiced.length) return;
    let on = true;
    compareSides(pointSegs(points), voiced).then((r) => on && setResult(r));
    return () => { on = false; };
  }, [key]);
  if (!points.length) return null;
  return (
    <section aria-label="Key points">
      <h2>Your key points</h2>
      <ul className="points">
        {points.map((text, i) => {
          const own = result?.ok ? result.lines.filter((l) => l.signedId === `p${i}`) : [];
          const off = own.find((l) => l.kind !== "same");
          const state = !own.length ? "wait" : !off ? "said" : own.every((l) => l.kind === "missing") ? "not" : "changed";
          const label = { wait: result || (!live && !voiced.length) ? "Could not check" : live && !voiced.length ? "Not said yet" : "Checking", said: "Said", not: live ? "Not said yet" : "Not said", changed: "Check this" }[state];
          return (
            <li key={i} className={state === "wait" || (state === "not" && live) ? "dim" : ""}>
              <Icon name={state === "said" ? "check" : state === "wait" || (state === "not" && live) ? "dot" : "alert"} />
              <span>{text}{state === "changed" && off?.voiced && <small>Voiced: “{off.voiced}”</small>}</span>
              <strong>{label}</strong>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Result({ session, points, onBack, initialMarks = [] }: { initialMarks?: Moment[]; session: Session; points: string[]; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopAt = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const [signed, setSigned] = useState(session.signed.segments);
  const asl = session.way === "to-asl";
  const [voiced, setVoiced] = useState(() => (asl ? joined(session.voiced.segments) : session.voiced.segments));
  const [compared, setCompared] = useState(session.compared);
  const [busy, setBusy] = useState(false);
  const [marks, setMarks] = useState<Moment[]>(initialMarks);
  const [now, setNow] = useState(0);
  const [card, setCard] = useState<Line | null>(null);
  const [selected, setSelected] = useState(() => new Set<string>());
  const [decisions, setDecisions] = useState(() => new Map<string, Decision>());
  const [replay, setReplay] = useState<{ line: Line; start: number; end: number } | null>(null);
  const [showCards, setShowCards] = useState(false);
  const incomplete = !signed.length || !voiced.length;
  const lines = compared.ok && !incomplete ? compared.lines : [];
  const flagged = lines.filter(l => l.kind !== "same");
  const ordered = [...flagged, ...lines.filter(l => l.kind === "same")];
  const checks = ordered.filter(l => l.kind !== "same" || selected.has(reviewKey(l)));
  const pending = checks.filter((l) => !decisions.has(reviewKey(l)));
  const openLive = marks.flatMap(m => m.kind === "question" ? [m.line] : []);
  const lastMark = marks.findLast(m => m.kind === "bookmark");
  const total = Math.max(1, ...signed.map((s) => s.end), ...voiced.map((s) => s.end), video.current?.duration || 0);
  const alerts = useMemo(() => new Set(flagged.flatMap((l) => [...(l.signedIds ?? [l.signedId]), ...l.voicedIds])), [compared]);

  useEffect(() => {
    heading.current?.focus();
    if (checks.length && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([120, 80, 120]);
  }, []);

  const play = (s?: Seg) => {
    const v = video.current;
    if (!v || !s) return;
    stopAt.current = s.end + 0.4;
    v.currentTime = Math.max(0, s.start - 0.4);
    void v.play();
    if (innerWidth < 900) v.scrollIntoView({ block: "center" });
  };
  const again = async (s: Seg[], v: Seg[]) => {
    setSigned(s);
    setVoiced(v);
    setBusy(true);
    const next = await compareSides(s, v, session.way);
    if (next.ok) {
      const keys = new Set(next.lines.map(reviewKey));
      setSelected(old => new Set([...old].filter(k => keys.has(k))));
      setDecisions((old) => new Map([...old].filter(([k]) => keys.has(k))));
    }
    setCompared(next);
    setBusy(false);
  };
  const fix = (line: Line, side: "signed" | "voiced", text: string) => {
    const ids = side === "signed" ? line.signedIds ?? [line.signedId] : line.voicedIds;
    const source = side === "signed" ? signed : voiced;
    const anchor = side === "signed" ? voiced.find((s) => s.id === line.voicedIds[0]) : signed.find((s) => s.id === line.signedId);
    const at = anchor?.end ?? 0;
    const updated = ids[0] ? replaceQuote(source, ids, line[side], text)
      : [...source, { id: "fix-" + crypto.randomUUID(), start: at, end: at, text }].sort((x, y) => x.start - y.start);
    return side === "signed" ? again(updated, voiced) : again(signed, updated);
  };
  const replies = checks.flatMap(l => {
    const choice = decisions.get(reviewKey(l));
    return typeof choice === "object" ? [choice.reply] : [];
  });
  const save = (what: "questions" | "replies" | "record") => {
    const text = what === "replies" ? ["Typed replies I confirmed", ...replies].join("\n\n")
      : what === "questions" ? questions([...openLive, ...pending], session.way) : record(session, lines, decisions, selected);
    if (phone) return phone.share(text);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    a.download = `as-signed-${what}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const lane = (segs: Seg[], who: string, cls: string) => (
    <div className={cls} role="group" aria-label={who}>
      {segs.map((s) => (
        <button key={s.id} className={alerts.has(s.id) ? "alert" : ""} style={{ left: `${(s.start / total) * 100}%`, width: `${(Math.max(0.2, s.end - s.start) / total) * 100}%` }}
          onClick={() => play(s)} title={s.text} aria-label={`${who} at ${clock(s.start)}: ${s.text}`} />
      ))}
    </div>
  );

  return (
    <div className="session">
      <div className="stage">
        {session.video && (
          <>
            <video ref={video} src={session.video} poster={session.avatar ? `/samples/${session.scene}.webp` : phone && BLANK} muted={session.practice} controls playsInline preload="metadata" aria-label="The signing"
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                setNow(t);
                if (stopAt.current && t >= stopAt.current) { e.currentTarget.pause(); stopAt.current = 0; }
              }} />
            {session.practice && <p className="note">This clip has the sample audio. Your own voicing is shown in the text.</p>}
            {session.avatar && <p className="note">The signer in this sample is an avatar made with Sign-Speak, not a person.</p>}
            <div className="track" style={{ position: "relative" }}>
              {lane(signed, "Signed", "s")}
              {!session.practice && voiced.some((s) => s.end > s.start) && lane(voiced, "Voiced", "v")}
              <i style={{ left: `${Math.min(100, (now / total) * 100)}%` }} />
            </div>
          </>
        )}
        <p className="legend"><span>Signed</span><span>{asl ? "Said aloud" : "Voiced"}</span></p>
        {session.video && <>
          <div className="row">
            <button className="btn small" onClick={() => {
              const t = video.current?.currentTime ?? 0;
              setMarks((old) => old.some((m) => m.kind === "bookmark" && Math.abs(m.at - t) < 0.5) ? old : [...old, bookmark(t)]);
            }}><Icon name="bookmark" /> Mark this moment</button>
            <span className="note" role="status">{lastMark ? `Last marked at ${clock(lastMark.at)}` : "Save a moment for replay, even without an alert."}</span>
          </div>
          <Recap onResolve={question => setMarks(all => toggleQuestion(all, question))} moments={marks} file={session.video} way={session.way} practice={session.practice} beforeReplay={() => video.current?.pause()} />
        </>}
        {!asl && <Points points={points} voiced={voiced} />}
        <InAsl clip={asl ? "missed" : "result"} label="How to read this, in ASL" />
      </div>

      <div>
        <div className="verdict" role="status">
          <h1 ref={heading} tabIndex={-1} style={{ outline: "none" }}>
            {busy ? "Checking again" : incomplete ? !signed.length && !voiced.length ? "No signing or speech came through" : !signed.length ? "We could not read the signing" : "We could not hear the speech" : !compared.ok || !lines.length ? "We could not compare the two sides" : checks.length === 0 ? "No line stands out" : !pending.length ? openLive.length ? "Live questions remain" : "Review complete" : pending.length === 1 ? "1 line to check" : `${pending.length} lines to check`}
          </h1>
          <p className="dim">
            {incomplete ? "We need both sides to compare. Check that the microphone picks up the speaker and the camera shows the signer’s hands and face." : !compared.ok ? "Both texts are below. We are not making any claim about them." : checks.length ? asl ? "You watched the signing, so you decide. We can be wrong about either side." : "Look at your own video, then decide. We can be wrong about either side." : lines.length ? asl ? "We found no number, day, “not” or condition missing from the signing. We can miss one, so read both sides below." : "That does not prove every word was right. Read both sides below." : "Try a brighter picture with your hands and face inside the frame."}
          </p>
          {ordered.length > flagged.length && <p className="note">Did we miss something? Choose <strong>Check this line too</strong> below to replay it, correct our reading or ask the room.</p>}
          {!!openLive.length && <p>Also check your {openLive.length} saved live {openLive.length === 1 ? "question" : "questions"} by the video. These stay separate from this reading and are included in open questions.</p>}
          {!!checks.length && <p className="progress"><progress aria-label="Lines reviewed" max={checks.length} value={checks.length - pending.length} /> {checks.length - pending.length} of {checks.length} reviewed</p>}
        </div>
        {!busy && !lines.length && <details className="more" onToggle={e => { setShowCards(e.currentTarget.open); if (e.currentTarget.open) video.current?.pause(); }}>
          <summary>Ask without recording again</summary>
          {showCards && <PrivateCards />}
        </details>}
        {!incomplete && !compared.ok && <button className="btn main" onClick={() => again(signed, voiced)} disabled={busy}>Try the comparison again</button>}
        <ul className="lines" aria-busy={busy} inert={busy}>
          {(incomplete || !compared.ok) && [["Signed", signed], ["Voiced", voiced]].map(([who, segs]) => (
            <li key={who as string} className="line"><h2>{who as string}</h2><p>{(segs as Seg[]).map((s) => s.text).join(" ") || "Nothing"}</p></li>
          ))}
          {ordered.map((l) => {
            const key = reviewKey(l);
            const manual = l.kind === "same";
            if (manual && !selected.has(key)) return (
              <li className="line same" key={l.id + key}>
                <Pair line={l} way={session.way} />
                <div><button className="btn small" onClick={() => setSelected(old => new Set(old).add(key))}>
                  Check this line too
                </button></div>
              </li>
            );
            const clip = replayWindow(l, signed, session.practice ? [] : voiced);
            return <CheckLine key={l.id + key} line={l} way={session.way}
              remove={manual ? () => setSelected(old => {
                const next = new Set(old);
                next.delete(key);
                return next;
              }) : undefined}
              decision={decisions.get(key)} decide={(d) => setDecisions((old) => {
                const next = new Map(old);
                if (d) next.set(key, d);
                else next.delete(key);
                return next;
              })}
              canPlay={!!session.video && !!clip} onPlay={() => {
                video.current?.pause();
                if (clip) setReplay({ line: l, ...clip });
              }}
              onFix={(side, text) => void fix(l, side, text)} onCard={() => { video.current?.pause(); setCard(l); }} />;
          })}
        </ul>
        <div className="row">
          {!!(pending.length + openLive.length) && <button className="btn main" onClick={() => save("questions")} disabled={busy}><Icon name="save" /> Save open questions only</button>}
          {!!replies.length && <button className="btn" onClick={() => save("replies")} disabled={busy}><Icon name="save" /> Save confirmed replies only</button>}
          <button className="btn" onClick={() => save("record")} disabled={!lines.length || busy}><Icon name="save" /> Save this record</button>
          <button className="btn quiet" onClick={onBack}><Icon name="bin" /> Delete and go back</button>
        </div>
        <p className="note">The full record includes both readings and your decisions. Typed replies are saved separately. Saved files may contain private words. Closing this page clears the review.</p>
      </div>
      {replay && session.video && <Replay practice={session.practice} {...replay} src={session.video} way={session.way} onClose={() => setReplay(null)} />}
      {card !== null && <RoomCard text={asl ? askFor(card) : card.signed} title={asl ? "From the person who is Deaf:" : undefined} onConfirm={reply => setDecisions(old => new Map(old).set(reviewKey(card), { reply }))}
        onClose={() => setCard(null)} />}
    </div>
  );
}
