import { useEffect, useRef, useState } from "react";
import { compareSides, getSample, loadPoints, read, savePoints, SCENES, type Sample, type Scene, type Session } from "../api";
import { Bar, Icon, InAsl, Mark } from "../ui";
import { Capture } from "./Capture";
import { Interpret } from "./Interpret";
import { Live } from "./Live";
import { Result } from "./Result";

const SAMPLES = [
  { id: "clinic", title: "At the clinic", about: "A medicine, an allergy and a decision about surgery." },
  { id: "interview", title: "Job interview", about: "Who led the project, and on what condition." },
  { id: "school", title: "School meeting", about: "One small word changes what the school hears." },
  { id: "home", title: "Calling the landlord", about: "The voicing was right. We were the ones who misread." },
];
type View = { at: "start" } | { at: "busy"; label: string } | { at: "record" } | { at: "live" } | { at: "interpret"; sample: Sample } | { at: "result"; session: Session };

export function Check() {
  const [view, setView] = useState<View>({ at: "start" });
  const [problem, setProblem] = useState("");
  const [points, setPoints] = useState(loadPoints);
  const [scene, setScene] = useState<Scene>("clinic");
  const [agreed, setAgreed] = useState(false);
  const run = (work: () => Promise<Session>, label: string) => {
    const from = view;
    setProblem("");
    setView({ at: "busy", label });
    work().then(
      (session) => { scrollTo(0, 0); setView({ at: "result", session }); },
      (e: Error) => { setProblem(e.message); setView(from.at === "busy" || from.at === "live" ? { at: "start" } : from); },
    );
  };
  const openSample = (id: string) => run(async () => {
    const s = await getSample(id);
    return { title: s.title, video: `/samples/${id}.mp4`, avatar: true, scene: id, signed: s.signed, voiced: s.voiced, compared: s.compared };
  }, "Opening the sample");
  const readSample = (id: string) => run(async () => {
    const file = await (await fetch(`/samples/${id}.mp4`)).blob();
    return check(file, id as Scene, true, `/samples/${id}.mp4`);
  }, "Sign-Speak is reading this sample now. It takes 20 to 60 seconds");
  const check = async (file: Blob, sc: Scene, avatar = false, url = ""): Promise<Session> => {
    const r = await read(file, "both", SCENES[sc].hint);
    const signed = r.signed!, voiced = r.voiced!;
    return { title: SCENES[sc].name, video: url || URL.createObjectURL(file), avatar, scene: sc, signed, voiced, compared: await compareSides(signed.segments, voiced.segments).catch(() => ({ ok: false as const, reason: "offline" })) };
  };
  const recorded = (file: Blob) => run(() => check(file, scene), "Reading the signing and the voice. It takes 20 to 60 seconds");
  const interpret = (id: string) => {
    setView({ at: "busy", label: "Opening the sample" });
    getSample(id).then((sample) => setView({ at: "interpret", sample }), (e: Error) => { setProblem(e.message); setView({ at: "start" }); });
  };
  const back = () => {
    if (view.at === "result" && view.session.video?.startsWith("blob:")) URL.revokeObjectURL(view.session.video);
    history.replaceState(null, "", "/check");
    setProblem("");
    setView({ at: "start" });
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const q = new URLSearchParams(location.search);
    const s = q.get("sample");
    if (s && SAMPLES.some((x) => x.id === s)) openSample(s);
    else if (q.has("interpret")) interpret("clinic");
  }, []);

  if (view.at === "live") return <Live points={points} onEnd={recorded} onExit={back} />;
  return (
    <>
      <Bar>{view.at !== "start" && view.at !== "busy" && <button className="btn quiet" onClick={back}><Icon name="back" /> Back</button>}</Bar>
      <main id="main" className="app">
        {problem && <p className="bad" role="alert" style={{ marginBottom: 24 }}>{problem}</p>}
        {view.at === "busy" && <div className="busy" role="status"><Mark busy /><h1 style={{ fontSize: "1.7rem" }}>{view.label}</h1></div>}
        {view.at === "result" && <Result key={view.session.title + view.session.video} session={view.session} points={points} onBack={back} />}
        {view.at === "interpret" && <Interpret sample={view.sample} run={run} />}
        {view.at === "record" && (
          <>
            <header><h1>Check a conversation</h1><p className="dim">Put the phone where it sees your hands and face, and hears the interpreter.</p></header>
            <div className="split">
              <div className="glass panel">
                <Setup {...{ scene, setScene, agreed, setAgreed }} />
                {agreed && <Capture video audio label="Start recording" onDone={recorded} />}
              </div>
              <div className="glass panel" style={{ alignContent: "start" }}>
                <h2 style={{ fontSize: "1.5rem" }}>Or use a video you have</h2>
                <p className="dim">It needs the signing and the interpreter's voice in one file. Up to 3 minutes and 50 MB.</p>
                <label className="field">
                  <span>Choose a video</span>
                  <input type="file" accept="video/*" disabled={!agreed} onChange={(e) => e.target.files?.[0] && recorded(e.target.files[0])} />
                </label>
                {!agreed && <p className="note">First say that everyone agreed.</p>}
              </div>
            </div>
          </>
        )}
        {view.at === "start" && (
          <>
            <header>
              <h1>What do you want to check?</h1>
              <p className="dim">You sign, an interpreter speaks. See both sides next to each other.</p>
              <div><InAsl clip="about" label="Watch this in ASL" /></div>
            </header>
            <div className="ways">
              <button className="way glass" onClick={() => interpret("clinic")}><Icon name="mic" /><h2>Try it alone</h2><span>A sample signer signs. You are the interpreter. No Deaf signer or interpreter needed.</span></button>
              <button className="way glass" onClick={() => setView({ at: "record" })}><Icon name="camera" /><h2>Record or upload</h2><span>Check a real conversation after it happened.</span></button>
              <button className="way glass" onClick={() => { setView(agreed ? { at: "live" } : { at: "record" }); if (!agreed) setProblem("Before you go live, say that everyone agreed. Then press Go live."); }}><Icon name="live" /><h2>Go live</h2><span>Eyes on your interpreter. The screen changes only when a line needs a check.</span></button>
            </div>
            <section className="block">
              <h2>Open a sample</h2>
              <p>Real results from the Sign-Speak API. The signers are avatars, so no one's private words are used.</p>
              <div className="samples">
                {SAMPLES.map((s) => (
                  <div key={s.id} className="sample">
                    <button className="sample" onClick={() => openSample(s.id)}><img src={`/samples/${s.id}.webp`} alt="" loading="lazy" /><strong>{s.title}</strong><span>{s.about}</span></button>
                    <button className="btn quiet" style={{ minHeight: 44, fontSize: "0.95rem" }} onClick={() => readSample(s.id)}>Read it live now</button>
                  </div>
                ))}
              </div>
            </section>
            <PointsEditor points={points} change={(p) => { setPoints(p); savePoints(p); }} />
          </>
        )}
        {view.at === "record" && agreed && <div className="block"><button className="btn" onClick={() => setView({ at: "live" })}><Icon name="live" /> Go live instead</button></div>}
      </main>
    </>
  );
}

function Setup({ scene, setScene, agreed, setAgreed }: { scene: Scene; setScene: (s: Scene) => void; agreed: boolean; setAgreed: (v: boolean) => void }) {
  return (
    <>
      <label className="field"><span>Where are you?</span>
        <select value={scene} onChange={(e) => setScene(e.target.value as Scene)}>{Object.entries(SCENES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>
      </label>
      <label className="tick"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>Everyone here agreed to be recorded, the interpreter too. <span className="dim">The recording goes to Sign-Speak to be read, then we delete the upload. Sign-Speak keeps the text result for 30 days. A language model at Sarvam or Cloudflare compares the two texts.</span></span>
      </label>
      <InAsl clip="consent" label="Watch this in ASL" />
    </>
  );
}

function PointsEditor({ points, change }: { points: string[]; change: (p: string[]) => void }) {
  const [text, setText] = useState("");
  return (
    <section className="block">
      <h2>Key points</h2>
      <p>Before you go, write what must be said. We then check that each point was voiced. Your own words are the truth here, so our reading of your signing cannot get in the way.</p>
      <InAsl clip="points" label="Watch this in ASL" />
      <ul className="points" style={{ maxWidth: 760 }}>
        {points.map((p, i) => (
          <li key={i}><Icon name="dot" /><span>{p}</span><button className="icon-btn" aria-label={`Remove: ${p}`} onClick={() => change(points.filter((_, j) => j !== i))}><Icon name="bin" /></button></li>
        ))}
      </ul>
      <form style={{ display: "flex", gap: 10, maxWidth: 760, flexWrap: "wrap" }} onSubmit={(e) => { e.preventDefault(); if (text.trim() && points.length < 8) { change([...points, text.trim()]); setText(""); } }}>
        <label className="sr" htmlFor="point">A key point</label>
        <span className="field" style={{ flex: "1 1 300px" }}><input id="point" type="text" maxLength={160} value={text} onChange={(e) => setText(e.target.value)} placeholder="I am allergic to peanuts" /></span>
        <button className="btn" disabled={!text.trim() || points.length >= 8}>Add</button>
      </form>
      <p className="note">Kept on this device, and sent only to be compared when you check a conversation. Up to 8.</p>
    </section>
  );
}
