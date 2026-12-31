import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import type { Compared, Seg } from "../shared/types";
import { compareSides, getSample, type Sample } from "./api";
import { Pair, why } from "./check/Lines";
import type { stage } from "./stage";
import { Bar, Icon, InAsl } from "./ui";

gsap.registerPlugin(ScrollTrigger);
const REPO = "https://github.com/LSUDOKO/as-signed";
const APK = `${REPO}/releases/latest/download/as-signed.apk`;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The signing has moved on to the next sentence by now, and the day was never in it. */
const MISSED_AT = 6;
type Phase = "play" | "missed" | "asl" | "again" | "seen" | "done";
const CLIP: Record<Phase, string> = { play: "main", missed: "main", done: "main", asl: "asl", again: "again", seen: "again" };

const Lane = ({ name, side, segs, now, end, lost }: { name: string; side: "said" | "signed"; segs: Seg[]; now: number; end: number; lost?: string }) => {
  const last = segs.filter((s) => s.start <= now).at(-1);
  return (
    <div className={`lane ${side}`}>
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
  const canvas = useRef<HTMLCanvasElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const scene = useRef<ReturnType<typeof stage>>(null);
  const [painted, setPainted] = useState(false);
  const [phase, setPhase] = useState<Phase>("play");
  const [now, setNow] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(true);
  const [sample, setSample] = useState<Sample | null>(null);
  const still = useRef(calm());
  const alert = phase === "missed" || phase === "asl" || phase === "again";
  const over = phase === "seen" || phase === "done";

  useEffect(() => {
    void getSample("meeting").then(setSample, () => {});
    let gone = false;
    // Without WebGL the still signer stays, and the words tell the same story.
    import("./stage").then((m) => { if (!gone) scene.current = m.stage(canvas.current!, video.current!, place.current!, still.current, () => setPainted(true)); }).catch(() => {});
    if (!still.current) {
      gsap.from(".word", { opacity: 0, y: 40, filter: "blur(18px)", duration: 1.3, stagger: 0.12, ease: "expo.out", clearProps: "all" });
      gsap.from(".pitch > *", { opacity: 0, y: 20, duration: 1, delay: 0.4, stagger: 0.1, ease: "expo.out", clearProps: "all" });
    }
    return () => { gone = true; scene.current?.stop(); scene.current = null; };
  }, []);
  // A new clip starts by itself, except for people who asked for less motion.
  useEffect(() => {
    if (phase === "missed" || phase === "seen" || phase === "done") return;
    if (phase === "play" && still.current) return;
    void video.current?.play().catch(() => {});
  }, [phase]);
  useEffect(() => {
    scene.current?.part(alert ? 1 : 0);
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
  const tick = (t: number) => {
    if (phase === "play" || phase === "missed") setNow(t);
    if (phase === "play" && t > MISSED_AT) setPhase("missed");
  };
  const signing = phase === "asl" ? "An avatar signs the spoken line: the team meeting is on Thursday at ten" : phase === "again" ? "The interpreter signs: the meeting is on Thursday" : "An interpreter signs what a colleague says";
  return (
    <section ref={root} className={`hero ${alert ? "alert" : ""}`} aria-label="A recorded conversation">
      <div className="flood" aria-hidden="true" />
      <canvas ref={canvas} aria-hidden="true" />
      <video ref={video} src={`/scene/${CLIP[phase]}.mp4`} muted={muted} playsInline preload="auto" className="sr" tabIndex={-1} aria-hidden="true" onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
        onEnded={() => { if (phase === "again") setPhase("seen"); else if (phase === "asl") setPhase("missed"); }} />
      <div className="mark-row">
        <span className="word chrome" aria-hidden="true">as</span>
        <div ref={place} className={`signer ${painted ? "on" : ""}`} role="img" aria-label={signing} />
        <div className="right">
          {!alert && <span className="word chrome" aria-hidden="true">signed</span>}
          <div role="status">
            {alert && <><p className="lede">Said aloud. We did not see it signed.</p><p className="giant">{line?.voicedKey || "Thursday"}</p><p className="lede">“{line?.voiced ?? "The team meeting moves to Thursday at ten."}”</p></>}
          </div>
        </div>
      </div>
      <div className="pitch">
        {alert ? (
          <>
            <p className="lede">{phase === "asl" ? "Another avatar signs the spoken line for you." : phase === "again" ? "You asked. The interpreter signs it again." : "Your eyes were on the interpreter. The whole screen told you."}</p>
            <div className="row">
              <button className="btn main" onClick={() => setPhase("again")} disabled={phase === "again"}><Icon name="card" /> {phase === "again" ? "Asked. Watch the interpreter" : "Ask again"}</button>
              <button className="btn" onClick={() => setPhase("asl")} disabled={phase === "again"}><Icon name="hands" /> See it in ASL</button>
            </div>
          </>
        ) : (
          <>
            <div>
              <h1><span className="sr">As Signed. </span>{over ? "Now you know the day." : "It was said. Did it reach you?"}</h1>
              <p className="lede">{over ? "The interpreter signed it again, and the screen went quiet." : "Your interpreter signs and you watch. When a day, a number or a “not” is spoken and we do not see it signed, your screen turns yellow."}</p>
            </div>
            <div className="row">
              <a className="btn main" href="/check">Check a conversation</a>
              {over ? <button className="btn" onClick={again}><Icon name="play" /> Play it again</button> : <a className="btn" href="#try">Change a word yourself</a>}
            </div>
          </>
        )}
      </div>
      <div className="deck">
        {sample && (
          <div className="lanes" aria-hidden="true">
            <Lane name="Said aloud" side="said" segs={sample.voiced.segments} now={now} end={11.5} />
            <Lane name="Signed to you" side="signed" segs={sample.signed.segments} now={now} end={11.5} lost={alert ? line?.signedId : undefined} />
          </div>
        )}
        <div className="controls">
          <button className="btn small" onClick={() => { const v = video.current!; if (v.paused) void v.play(); else v.pause(); }}><Icon name={paused ? "play" : "pause"} /> {paused ? "Play" : "Pause"}</button>
          <button className="btn small" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}><Icon name="voice" /> {muted ? "Turn the voice on" : "Turn the voice off"}</button>
          <p className="note">A replay of a real reading by IRIS 5. The signer is a Sign-Speak avatar and the voice is generated.</p>
        </div>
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
  useEffect(() => { void getSample("meeting").then((s) => { setSample(s); setSaid(s.voicing); }, () => setLoadFailed(true)); }, []);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    if (sample && location.hash === "#try") document.getElementById("try")?.scrollIntoView({ behavior: "instant" });
  }, [sample]);
  if (!sample) return <section id="try" className="section" role="status">
    {loadFailed ? <>The sample did not load. <a href="/check">Try another sample</a></> : "Loading the meeting…"}
  </section>;
  const empty = !said.some((t) => t.trim());
  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || empty) return;
    setResult(null);
    setBusy(true);
    setResult(await compareSides(sample.signed.segments, said.filter((t) => t.trim()).map((text, i) => ({ id: `s${i}`, start: i, end: i + 1, text })), "to-asl"));
    setBusy(false);
  };
  const raised = result?.ok ? result.lines.filter((l) => l.kind !== "same") : [];
  return (
    <section className="section" id="try">
      <h2>Change a word. See if we notice.</h2>
      <p className="lead">The signing below is fixed: IRIS 5 read it from the clip above. Change what the speaker says, in any words you like. Rephrasing should stay quiet. A new day, number, “not” or “if” should not.</p>
      <form className="try glass" onSubmit={check}>
        <fieldset disabled={busy}>
          <legend>Said aloud</legend>
          {said.map((t, i) => <input key={i} type="text" aria-label={`Spoken line ${i + 1}`} maxLength={200} value={t} onChange={(e) => { setResult(null); setSaid(said.map((x, j) => (j === i ? e.target.value : x))); }} />)}
        </fieldset>
        <div>
          <h3>Signed to you</h3>
          {sample.signed.segments.map((s) => <p key={s.id}>{s.text}</p>)}
        </div>
        <div className="row">
          <button className="btn main" disabled={busy || empty}>{busy ? "Comparing by meaning" : "Check it"}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => { setSaid(["Good morning, thank you all for being here.", "Our team meeting starts at ten.", "Email me if you can't make it.", "Please bring the report, two copies."]); setResult(null); }}>Use a faithful version</button>
        </div>
      </form>
      <div role="status" className="lines">
        {empty && <p>Type at least one spoken line to compare.</p>}
        {result && !result.ok && <p className="bad">We could not compare the two sides just now. Please try again.</p>}
        {result?.ok && !raised.length && <p className="calm"><Icon name="check" /> Your screen stays quiet. We found no day, number, “not” or condition missing.</p>}
        {raised.map((l) => <div key={l.id} className="line check"><h3>{why(l, "to-asl")}</h3><Pair line={l} way="to-asl" /></div>)}
      </div>
    </section>
  );
}

const PLACES = [
  { id: "school", sample: "", title: "In class", said: "The exam is on Tuesday, chapters four to six.", text: "Point a phone at the interpreter, or check the recorded lecture tonight." },
  { id: "meeting", sample: "meeting", title: "At work", said: "The team meeting moves to Thursday.", text: "In the room, or beside the video call." },
  { id: "interview", sample: "interview", title: "In a job interview", said: "I led the project.", text: "You signed that. Did the interpreter say it, or “I helped out”?" },
  { id: "home", sample: "home", title: "With the landlord", said: "The rent goes up in March.", text: "A date you will have to act on." },
];

export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".place img").forEach((el) => gsap.fromTo(el, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: "none", scrollTrigger: { trigger: el.parentElement, scrub: true } }));
      gsap.from(".bars div", { "--w": "0%", duration: 1.2, stagger: 0.15, ease: "expo.out", scrollTrigger: { trigger: ".bars", start: "top 80%" } });
    }, root);
    const glow = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>(".glass");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--gx", `${e.clientX - r.left}px`);
      el.style.setProperty("--gy", `${e.clientY - r.top}px`);
    };
    addEventListener("pointermove", glow, { passive: true });
    return () => { ctx.revert(); removeEventListener("pointermove", glow); };
  }, []);
  return (
    <div className="home" ref={root}>
      <Bar>
        <a href="#places">Where it helps</a>
        <a href="#calls">Calls and phone</a>
        <a href="#results">Results</a>
        <a href="https://youtu.be/W4wr8M-FOVo">Watch the demo (2:58)</a>
        <a href={REPO}>GitHub</a>
        <a className="btn main small" href="/check">Open the app</a>
      </Bar>
      <main id="main">
        <Stage />
        <section className="section halves" id="ways">
          <h2>An interpreted conversation has two halves. You only see one of them.</h2>
          <div>
            <a href="/check?sample=meeting"><h3 className="c-said">What was said to you</h3><p>Someone speaks and the interpreter signs. You see the signing, and never the words behind it.</p><span>Open the team meeting</span></a>
            <a href="/check?sample=interview"><h3 className="c-signed">What was said for you</h3><p>You sign and the interpreter speaks. “I led the team” can reach the room as “I helped out”.</p><span>Open the job interview</span></a>
          </div>
          <InAsl clip="about" label="Watch this in ASL" />
        </section>
        <Try />
        <section className="section" id="places">
          <h2>Anywhere someone speaks and an interpreter signs</h2>
          <div className="places">
            {PLACES.map((p) => (
              <article key={p.id} className="place">
                <img src={`/places/${p.id}.webp`} alt="" width="1200" height="800" loading="lazy" />
                <div><h3>{p.title}</h3><p className="quote">“{p.said}”</p><p>{p.text}</p>{p.sample && <a href={`/check?sample=${p.sample}`}>Open the sample</a>}</div>
              </article>
            ))}
          </div>
        </section>
        <section className="section duo" id="calls">
          <div className="glass">
            <img src="/scene/float.webp" alt="A small yellow window over a video call. It says: said aloud, we did not see it signed. Thursday." width="1280" height="800" loading="lazy" />
            <h2>It floats over your video call</h2>
            <p>Share the browser tab with your Google Meet, Zoom or Teams call. A small window stays on top, quiet, until something was said that we did not see signed. Nothing to install, and nobody else has to change anything.</p>
            <a className="btn main" href="/check?live">Go live</a>
            <p className="note">Chrome or Edge on a computer. Tested in one real Google Meet call, with a signing avatar in place of the interpreter. Zoom and Teams are not tested yet. We accept one tab, never your whole screen. The picture is an illustration.</p>
          </div>
          <div className="glass">
            <img src="/scene/phone.webp" alt="A phone on a stand and a watch. Both are yellow and show the word Thursday." width="1280" height="853" loading="lazy" />
            <h2>In the room, use your phone</h2>
            <p>Stand it so that it sees the interpreter. The Android app keeps the screen on, buzzes on the table, and sends the word to your notifications, so a paired watch can show it too. You can also share a video to it from another app.</p>
            <a className="btn main" href={APK}><Icon name="save" /> Get the Android app</a>
            <p className="note">On an iPhone, open this site in Safari. There is also a <a href="https://github.com/LSUDOKO/as-signed#on-your-wrist">watch app</a>, which we tested in an emulator. A test alert from the Android app also reached a real watch through phone notifications. The picture is an illustration.</p>
          </div>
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
          <p className="note">Two people tried As Signed and liked the wrist alerts. One reported recovering missing information. We have no measured recovery rate or trial with a working interpreter. <a href={`${REPO}/blob/main/README.md#first-user-feedback`}>What the testers told us</a>. <a href={`${REPO}/blob/main/docs/RESULTS.md`}>Every sentence and result</a></p>
        </section>
        <section className="section end">
          <h2>Keep your eyes on the person signing to you.</h2>
          <div className="row"><a className="btn main" href="/check">Check a conversation</a><a className="btn" href={APK}>Get the Android app</a></div>
        </section>
      </main>
      <footer><span>As Signed. Built for the Sign-Speak IRIS 5 Hackathon.</span><span>Not for emergencies, a diagnosis, or talking with the police.</span></footer>
    </div>
  );
}
