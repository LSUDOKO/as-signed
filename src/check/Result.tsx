import { useEffect, useMemo, useRef, useState } from "react";
import { joined } from "../../shared/compare";
import type { Compared, Line, Seg } from "../../shared/types";
import { compareSides, pointSegs, type Session } from "../api";
import { phone } from "../phone";
import { BLANK, Icon, InAsl } from "../ui";
import { CheckLine, Pair, RoomCard, why } from "./Lines";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function record(session: Session, lines: Line[]): string {
  const head = [`As Signed record`, session.title, new Date().toLocaleString(), "", "Both columns were written by software and can be wrong. The video is the original.", ""];
  const body = lines.map((l) => `${l.kind === "same" ? "=" : "CHECK"}  ${l.kind === "same" ? "" : why(l, session.way) + "\n"}Signed: ${l.signed || "(nothing matched)"}\nSpoken: ${l.voiced || "(nothing matched)"}\n`);
  return [...head, ...body].join("\n");
}

export function Points({ points, voiced, live }: { points: string[]; voiced: Seg[]; live?: boolean }) {
  const [result, setResult] = useState<Compared | null>(null);
  const key = voiced.map((v) => v.text).join("|") + points.join("|");
  useEffect(() => {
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
          const label = { wait: result && !result.ok ? "Could not check" : live ? "Not said yet" : "Checking", said: "Said", not: live ? "Not said yet" : "Not said", changed: "Check this" }[state];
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

/** Words for the interpreter and the room. It asks, and blames nobody. */
export const askFor = (l: Line) => `Could you sign that again, please? I did not see this part: “${l.voicedKey || l.voiced}”`;

export function Result({ session, points, onBack }: { session: Session; points: string[]; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopAt = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const [signed, setSigned] = useState(session.signed.segments);
  const asl = session.way === "to-asl";
  const [voiced, setVoiced] = useState(() => (asl ? joined(session.voiced.segments) : session.voiced.segments));
  const [compared, setCompared] = useState(session.compared);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  const [card, setCard] = useState<Line | null>(null);
  const lines = compared.ok ? compared.lines : [];
  const checks = lines.filter((l) => l.kind !== "same");
  const total = Math.max(1, ...signed.map((s) => s.end), ...voiced.map((s) => s.end), video.current?.duration || 0);
  const alerts = useMemo(() => new Set(checks.flatMap((l) => [l.signedId, ...l.voicedIds])), [compared]);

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
    if (innerWidth < 900) v.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const again = async (s: Seg[], v: Seg[]) => {
    setSigned(s);
    setVoiced(v);
    setBusy(true);
    setCompared(await compareSides(s, v, session.way));
    setBusy(false);
  };
  const fix = (line: Line, side: "signed" | "voiced", text: string) => {
    if (side === "signed" && !line.signedId) {
      const at = voiced.find((v) => v.id === line.voicedIds[0])?.end ?? 0;
      return again([...signed, { id: `fix-${line.id}`, start: at, end: at, text }].sort((x, y) => x.start - y.start), voiced);
    }
    if (side === "signed") return again(signed.map((s) => (s.id === line.signedId ? { ...s, text: s.text.replace(line.signed, text) } : s)), voiced);
    const [first, ...rest] = line.voicedIds;
    if (!first) {
      const at = signed.find((s) => s.id === line.signedId)?.end ?? 0;
      return again(signed, [...voiced, { id: `fix-${line.id}`, start: at, end: at, text }].sort((x, y) => x.start - y.start));
    }
    const old = voiced.find((v) => v.id === first)!.text;
    return again(signed, voiced.filter((v) => !rest.includes(v.id)).map((v) => (v.id === first ? { ...v, text: old.includes(line.voiced) ? old.replace(line.voiced, text) : text } : v)));
  };
  const save = () => {
    if (phone) return phone.share(record(session, lines));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([record(session, lines)], { type: "text/plain" }));
    a.download = "as-signed-record.txt";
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
            <video ref={video} src={session.video} poster={session.avatar ? `/samples/${session.scene}.webp` : phone && BLANK} controls playsInline preload="metadata" aria-label="The signing"
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                setNow(t);
                if (stopAt.current && t >= stopAt.current) { e.currentTarget.pause(); stopAt.current = 0; }
              }} />
            {session.avatar && <p className="note">The signer in this sample is an avatar made with Sign-Speak, not a person.</p>}
            <div className="track" style={{ position: "relative" }}>
              {lane(signed, "Signed", "s")}
              {voiced.some((s) => s.end > s.start) && lane(voiced, "Voiced", "v")}
              <i style={{ left: `${Math.min(100, (now / total) * 100)}%` }} />
            </div>
          </>
        )}
        <p className="legend"><span>Signed</span><span>{asl ? "Said aloud" : "Voiced"}</span></p>
        {!asl && <Points points={points} voiced={voiced} />}
        <InAsl clip={asl ? "missed" : "result"} label="How to read this, in ASL" />
      </div>

      <div>
        <div className="verdict" role="status">
          <h1 ref={heading} tabIndex={-1} style={{ outline: "none" }}>
            {busy ? "Checking again" : !compared.ok ? "We could not compare the two sides" : !lines.length ? "We did not see any signing" : checks.length === 0 ? "No line stands out" : checks.length === 1 ? "1 line to check" : `${checks.length} lines to check`}
          </h1>
          <p className="dim">
            {!compared.ok ? "Both texts are below. We are not making any claim about them." : checks.length ? asl ? "You watched the signing, so you decide. We can be wrong about either side." : "Look at your own video, then decide. We can be wrong about either side." : lines.length ? asl ? "We found no number, day, “not” or condition missing from the signing. We can miss one, so read both sides below." : "That does not prove every word was right. Read both sides below." : "Try a brighter picture with your hands and face inside the frame."}
          </p>
        </div>
        {!compared.ok && <button className="btn main" onClick={() => again(signed, voiced)} disabled={busy}>Try the comparison again</button>}
        <ul className="lines" aria-busy={busy}>
          {!compared.ok && [["Signed", signed], ["Voiced", voiced]].map(([who, segs]) => (
            <li key={who as string} className="line"><h2>{who as string}</h2><p>{(segs as Seg[]).map((s) => s.text).join(" ") || "Nothing"}</p></li>
          ))}
          {checks.map((l) => (
            <CheckLine key={l.id + l.signed + l.voiced} line={l} way={session.way} canPlay={!!session.video && signed.some((s) => s.id === l.signedId && s.end > 0)} onPlay={() => play(signed.find((s) => s.id === l.signedId))}
              onFix={(side, text) => void fix(l, side, text)} onCard={() => setCard(l)} />
          ))}
          {lines.filter((l) => l.kind === "same").map((l) => <li key={l.id + l.signed + l.voiced} className="line same"><Pair line={l} way={session.way} /></li>)}
        </ul>
        <div className="row">
          <button className="btn" onClick={save} disabled={!lines.length}><Icon name="save" /> Save this record</button>
          <button className="btn quiet" onClick={onBack}><Icon name="bin" /> Delete and go back</button>
        </div>
        <p className="note">Nothing is saved here unless you save it. Closing this page deletes the video from it.</p>
      </div>
      {card !== null && <RoomCard text={asl ? askFor(card) : card.signed} title={asl ? "From the person who is Deaf:" : undefined} onClose={() => setCard(null)} />}
    </div>
  );
}
