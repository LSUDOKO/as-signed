import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import type { Compared, Seg } from "../shared/types";
import { compareSides, getSample, type Sample } from "./api";
import { Pair, why } from "./check/Lines";
import { Cutout } from "./Cutout";
import { Bar, Icon } from "./ui";

const REPO = "https://github.com/LSUDOKO/as-signed";
/** The signing has moved on to the next sentence by now, and the day was never in it. */
const MISSED_AT = 6;
type Phase = "play" | "missed" | "asl" | "again" | "seen" | "done";
const CLIP: Record<Phase, string> = { play: "main", missed: "main", done: "main", asl: "asl", again: "again", seen: "again" };

const Lane = ({ name, segs, now, end, lost }: { name: string; segs: Seg[]; now: number; end: number; lost?: string }) => {
  const last = segs.filter((s) => s.start <= now).at(-1);
  return (
    <div className="lane">
      <strong>{name}</strong>
      <div className="blocks" aria-hidden="true">
        {segs.map((s) => <i key={s.id} className={s.id === lost ? "lost" : ""} style={{ left: `${(s.start / end) * 100}%`, width: `${((s.end - s.start) / end) * 100}%`, "--done": Math.min(1, Math.max(0, (now - s.start) / (s.end - s.start))) } as React.CSSProperties} />)}
      </div>
      <p>{last?.text ?? " "}</p>
    </div>
  );
};

/** A recorded conversation that plays by itself. The words, the times and the result are the saved output of the real services. */
function Stage() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("play");
  const [now, setNow] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(true);
  const [sample, setSample] = useState<Sample | null>(null);
  const still = useRef(matchMedia("(prefers-reduced-motion: reduce)").matches);
  const alert = phase !== "play" && phase !== "seen" && phase !== "done";

  useEffect(() => {
    void getSample("meeting").then(setSample, () => {});
    if (!still.current) gsap.from(".hero h1, .hero .lede, .hero .row, .hero .signer", { opacity: 0, y: 30, duration: 0.9, stagger: 0.08, ease: "expo.out" });
  }, []);
  // A new clip starts by itself, except for people who asked for less motion.
  useEffect(() => {
    if (phase === "missed" || phase === "seen" || phase === "done") return;
    if (phase === "play" && still.current) return;
    void video.current?.play().catch(() => {});
  }, [phase]);
  useEffect(() => {
    const to = alert ? 150 : 0;
    if (still.current) gsap.set(root.current, { "--flood": `${to}%` });
    else gsap.to(root.current, { "--flood": `${to}%`, duration: alert ? 0.7 : 0.9, ease: alert ? "power3.out" : "power3.inOut" });
  }, [alert]);
  useEffect(() => {
    const v = video.current!;
    const sync = () => setPaused(v.paused);
    for (const e of ["play", "pause", "ended"]) v.addEventListener(e, sync);
    return () => { for (const e of ["play", "pause", "ended"]) v.removeEventListener(e, sync); };
  }, []);

  const line = sample?.compared.ok ? sample.compared.lines.find((l) => l.kind !== "same") : undefined;
  const again = () => { setNow(0); setPhase("play"); if (video.current) { video.current.currentTime = 0; void video.current.play().catch(() => {}); } };
  return (
    <section ref={root} className="hero" aria-label="A recorded conversation">
      <div className="flood" aria-hidden="true" />
      <div className="words">
        {!alert ? (
          <>
            <h1>{phase === "seen" || phase === "done" ? "Now you know the day." : <>It was said.<br />Did it reach you?</>}</h1>
            <p className="lede">{phase === "seen" || phase === "done" ? "The interpreter signed it again, and the screen went quiet. You never looked away from the person signing to you." : "Your interpreter signs and you watch. When a day, a number or a “not” is spoken and we do not see it signed, your screen turns yellow."}</p>
            <div className="row">
              <a className="btn main" href="/check">Check a conversation</a>
              {phase === "seen" || phase === "done" ? <button className="btn" onClick={again}><Icon name="play" /> Play it again</button> : <a className="btn" href="#try">Change a word yourself</a>}
            </div>
          </>
        ) : (
          <div role="status">
            <p className="lede">Said aloud. We did not see it signed.</p>
            <p className="giant">{line?.voicedKey || "Thursday"}</p>
            <p className="lede">“{line?.voiced ?? "The team meeting moves to Thursday at ten."}”</p>
            <div className="row">
              <button className="btn main" onClick={() => setPhase("again")} disabled={phase === "again"}><Icon name="card" /> {phase === "again" ? "Asked. Watch the interpreter" : "Ask again"}</button>
              <button className="btn" onClick={() => setPhase("asl")} disabled={phase === "again"}><Icon name="hands" /> See it in ASL</button>
            </div>
          </div>
        )}
      </div>
      <div className="figure">
        <Cutout video={video} src={`/scene/${CLIP[phase]}.mp4`} muted={muted} label={phase === "asl" ? "An avatar signs the spoken line: the team meeting is on Thursday at ten" : phase === "again" ? "The interpreter signs: the meeting is on Thursday" : "An interpreter signs what a colleague says"}
          onTime={(t) => { if (phase === "play" || phase === "missed") setNow(t); if (phase === "play" && t > MISSED_AT) setPhase("missed"); }}
          onEnd={() => { if (phase === "again") setPhase("seen"); else if (phase === "asl") setPhase("missed"); }} />
        <p className="note">{phase === "asl" ? "Another avatar signs the spoken line." : "Recorded. The signer is an avatar made with Sign-Speak, and the voice is generated."}</p>
      </div>
      {sample && (
        <div className="lanes" aria-hidden="true">
          <Lane name="Said aloud" segs={sample.voiced.segments} now={now} end={11.5} />
          <Lane name="Signed to you" segs={sample.signed.segments} now={now} end={11.5} lost={alert ? line?.signedId : undefined} />
        </div>
      )}
      <div className="controls">
        <button className="btn small" onClick={() => { const v = video.current!; if (v.paused) void v.play(); else v.pause(); }}><Icon name={paused ? "play" : "pause"} /> {paused ? "Play" : "Pause"}</button>
        <button className="btn small" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}><Icon name="voice" /> {muted ? "Turn the voice on" : "Turn the voice off"}</button>
      </div>
    </section>
  );
}

/** The judge's own test: change what was said, keep the signing, and compare for real. */
function Try() {
  const [sample, setSample] = useState<Sample | null>(null);
  const [said, setSaid] = useState<string[]>([]);
  const [result, setResult] = useState<Compared | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void getSample("meeting").then((s) => { setSample(s); setSaid(s.voicing); }, () => {}); }, []);
  if (!sample) return null;
  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult(await compareSides(sample.signed.segments, said.filter((t) => t.trim()).map((text, i) => ({ id: `s${i}`, start: i, end: i + 1, text })), "to-asl"));
    setBusy(false);
  };
  const raised = result?.ok ? result.lines.filter((l) => l.kind !== "same") : [];
  return (
    <section className="section" id="try">
      <h2>Change a word. See if we notice.</h2>
      <p className="lead">The signing below is fixed: IRIS 5 read it from the clip above. Change what the speaker says, in any words you like. Rephrasing should stay quiet. A new day, number, “not” or “if” should not.</p>
      <form className="try" onSubmit={check}>
        <fieldset>
          <legend>Said aloud</legend>
          {said.map((t, i) => <input key={i} type="text" aria-label={`Spoken line ${i + 1}`} maxLength={200} value={t} onChange={(e) => setSaid(said.map((x, j) => (j === i ? e.target.value : x)))} />)}
        </fieldset>
        <div>
          <h3>Signed to you</h3>
          {sample.signed.segments.map((s) => <p key={s.id}>{s.text}</p>)}
        </div>
        <div className="row">
          <button className="btn main" disabled={busy}>{busy ? "Comparing by meaning" : "Check it"}</button>
          <button type="button" className="btn" onClick={() => { setSaid(["Good morning, thank you all for being here.", "Our team meeting starts at ten.", "Email me if you can't make it.", "Please bring the report, two copies."]); setResult(null); }}>Use a faithful version</button>
        </div>
      </form>
      <div role="status" className="lines">
        {result && !result.ok && <p className="bad">We could not compare the two sides just now. Please try again.</p>}
        {result?.ok && !raised.length && <p className="calm"><Icon name="check" /> Your screen stays quiet. Every day, number, “not” and condition was also signed.</p>}
        {raised.map((l) => <div key={l.id} className="line check"><h3>{why(l, "to-asl")}</h3><Pair line={l} way="to-asl" /></div>)}
      </div>
    </section>
  );
}

export function Landing() {
  return (
    <div className="home">
      <Bar>
        <a href="#ways">Both directions</a>
        <a href="#calls">In your calls</a>
        <a href="#why">Why</a>
        <a href="#results">Results</a>
        <a href={REPO}>GitHub</a>
      </Bar>
      <main id="main">
        <Stage />
        <Try />
        <section className="section ways2" id="ways">
          <h2>An interpreted conversation has two halves. You only see one of them.</h2>
          <div className="halves">
            <a href="/check?sample=meeting">
              <h3>What was said to you</h3>
              <p>Someone speaks and the interpreter signs. You see the signing, and never the words behind it.</p>
              <span className="btn">Open the team meeting</span>
            </a>
            <a href="/check?sample=interview">
              <h3>What was said for you</h3>
              <p>You sign and the interpreter speaks. “I led the team” can reach the room as “I helped out”.</p>
              <span className="btn">Open the job interview</span>
            </a>
          </div>
        </section>
        <section className="section calls" id="calls">
          <div>
            <h2>It floats over your video call</h2>
            <p className="lead">Share the browser tab with your Google Meet, Zoom or Teams call. A small window stays on top, blue and quiet, until something was said that we did not see signed. Nothing to install, and nobody else has to change anything.</p>
            <a className="btn main" href="/check?live">Go live</a>
            <p className="note">Chrome or Edge on a computer. We tested this with a recorded call in a tab, not yet in a real meeting. We only ever accept one tab, never your whole screen. The picture is an illustration.</p>
          </div>
          <img src="/scene/float.webp" alt="A small yellow window over a video call. It says: said aloud, we did not see it signed. Thursday." width="1280" height="800" loading="lazy" />
        </section>
        <section className="section" id="why">
          <h2>The same lesson, through an interpreter</h2>
          <div className="bars" role="img" aria-label="Questions answered correctly: hearing adults 94.5 percent, deaf adults through an interpreter 41.6 percent">
            <div style={{ "--w": "94.5%" } as React.CSSProperties}><b>94.5%</b><span>Hearing adults, listening to the teacher</span></div>
            <div className="low" style={{ "--w": "41.6%" } as React.CSSProperties}><b>41.6%</b><span>Deaf adults, watching an interpreter</span></div>
          </div>
          <p className="lead">Questions answered correctly after a ten-minute art lesson. 19 deaf adults, 16 hearing adults and working school interpreters took part. Through a top interpreter who knew the lesson, the deaf adults judged the same lesson 94.3% clear and complete, so loss is not fate. What hurts is not knowing.</p>
          <blockquote><p>“I shouldn’t have to assume or guess.”</p><footer>A deaf adult in the study. <a href="https://doi.org/10.1093/jdsade/enae053">Crume and Langer, 2024</a></footer></blockquote>
        </section>
        <section className="section" id="results">
          <h2>What we measured, with the misses</h2>
          <table className="facts">
            <tbody>
              <tr><th scope="row">Said to you: changes we raised</th><td>24 of 30</td><td>Unseen text pairs written by another AI. It missed a manager’s signature that had to come first.</td></tr>
              <tr><th scope="row">Said to you: faithful signing we raised by mistake</th><td>2 of 30</td><td>The first unseen set gave 9 of 30. We fixed the cause, then tested on a new set.</td></tr>
              <tr><th scope="row">Said for you: changes we raised</th><td>36 of 40</td><td>And 4 of 40 faithful lines by mistake, on the first try.</td></tr>
              <tr><th scope="row">Short avatar clips where IRIS 5 changed or dropped a number or day</th><td>7 of 24</td><td>Each one would turn the screen yellow for no reason. So the screen shows what was said, never blames the interpreter, and leaves the decision to you.</td></tr>
            </tbody>
          </table>
          <p className="note">No Deaf signer or working interpreter has tested this yet. <a href={`${REPO}/blob/main/docs/RESULTS.md`}>Every sentence and result</a></p>
        </section>
        <section className="section end">
          <h2>Keep your eyes on the person signing to you.</h2>
          <a className="btn main" href="/check">Check a conversation</a>
        </section>
      </main>
      <footer><span>As Signed. Built for the Sign-Speak IRIS 5 Hackathon.</span><span>Not for emergencies, a diagnosis, or talking with the police.</span></footer>
    </div>
  );
}
