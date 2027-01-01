import { PrivateCards } from "./PrivateCards";
import { useEffect, useRef, useState } from "react";
import type { Way } from "../../shared/types";
import { compareSides, terms, getSample, liveOpen, loadPoints, read, savePoints, SCENES, type Sample, type Scene, type Session } from "../api";
import { Bar, Icon, InAsl, Mark, type IconName } from "../ui";
import { link, tell, unlink, watchCode } from "../watch";
import { Capture, LocalReview } from "./Capture";
import { Interpret } from "./Interpret";
import { Live, type Pace, type Source } from "./Live";
import type { Moment } from "./moments";
import { Result } from "./Result";

const SAMPLES: { id: string; way: Way; title: string; about: string }[] = [
  { id: "meeting", way: "to-asl", title: "Team meeting", about: "The meeting moved to another day. Was the day signed?" },
  { id: "clinic", way: "to-voice", title: "At the clinic", about: "A medicine, an allergy and a decision about surgery." },
  { id: "interview", way: "to-voice", title: "Job interview", about: "Who led the project, and on what condition." },
  { id: "school", way: "to-voice", title: "School meeting", about: "One small word changes what the school hears." },
  { id: "home", way: "to-voice", title: "Calling the landlord", about: "The voicing was right. We were the ones who misread." },
];
type View = { at: "cards" } | { at: "start" } | { at: "busy"; label: string } | { at: "record" } | { at: "consent" } | { at: "live"; source: Source } | { at: "interpret"; sample: Sample } | { at: "result"; session: Session; marks?: Moment[] };

export function Check() {
  const [view, setView] = useState<View>({ at: "start" });
  const [problem, setProblem] = useState("");
  const [points, setPoints] = useState(loadPoints);
  const [scene, setScene] = useState<Scene>("interview");
  const [way, setWay] = useState<Way>("to-asl");
  const [agreed, setAgreed] = useState(false);
  const [includePoints, setIncludePoints] = useState(false);
  const sessionPoints = way === "to-voice" && agreed && includePoints ? points : [];
  const [selected, setSelected] = useState<Blob | null>(null);
  const setup = {
    scene, setScene, agreed,
    setAgreed: (yes: boolean) => { setAgreed(yes); if (!yes) { setIncludePoints(false); setSelected(null); } },
    points: way === "to-voice" ? points : [],
    includePoints, setIncludePoints,
  };
  const [discreet, setDiscreet] = useState(false);
  const [pace, setPace] = useState<Pace>("adaptive");
  const [quiet, setQuiet] = useState(false);
  const [open, setOpen] = useState(true);
  useEffect(() => { if (view.at === "consent") void liveOpen().then(setOpen); }, [view.at]);
  const run = (work: () => Promise<Session>, label: string) => {
    const from = view;
    setProblem("");
    setView({ at: "busy", label });
    work().then(
      (session) => { scrollTo(0, 0); setView({ at: "result", session }); },
      (e: Error) => { setup.setAgreed(false); setProblem(e.message); setView(from.at === "busy" || from.at === "live" ? { at: "start" } : from); },
    );
  };
  const openSample = (id: string) => run(async () => {
    const s = await getSample(id);
    const own = SAMPLES.find((x) => x.id === id)!.way;
    setWay(own);
    return { title: s.title, video: `/samples/${id}.mp4`, avatar: true, scene: id, way: own, signed: s.signed, voiced: s.voiced, compared: s.compared };
  }, "Opening the sample");
  const readSample = (id: string) => run(async () => {
    const file = await (await fetch(`/samples/${id}.mp4`)).blob();
    return check(file, id, true, `/samples/${id}.mp4`);
  }, "Sign-Speak is reading this sample now. It takes 20 to 60 seconds");
  const check = async (file: Blob, sc: string, avatar = false, url = ""): Promise<Session> => {
    const place = SCENES[sc as Scene] ?? SCENES.interview;
    const own = SAMPLES.find((x) => x.id === sc && avatar)?.way ?? way;
    const r = await read(file, "both", place.hint);
    const signed = r.signed!, voiced = r.voiced!;
    return { title: place.name, video: url || URL.createObjectURL(file), avatar, scene: sc, way: own, signed, voiced, compared: await compareSides(signed.segments, voiced.segments, own) };
  };
  const recorded = (file: Blob) => run(() => check(file, scene), "Reading the signing and the voice. It takes about a minute, or two for a long one");
  const interpret = (id: string) => {
    setView({ at: "busy", label: "Opening the sample" });
    getSample(id).then((sample) => setView({ at: "interpret", sample }), (e: Error) => { setProblem(e.message); setView({ at: "start" }); });
  };
  const back = () => {
    if (view.at === "result" && view.session.video?.startsWith("blob:")) URL.revokeObjectURL(view.session.video);
    history.replaceState(null, "", "/check");
    setup.setAgreed(false);
    setProblem("");
    setView({ at: "start" });
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const q = new URLSearchParams(location.search);
    if (q.has("cards")) return setView({ at: "cards" });
    if (q.has("shared")) return void fetch("/__shared").then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b?.type.startsWith("video/")) { setSelected(b); setView({ at: "record" }); } }, () => {});
    if (q.has("live")) return setView({ at: "consent" });
    const s = q.get("sample");
    if (s && SAMPLES.some((x) => x.id === s)) openSample(s);
    else if (q.has("interpret")) interpret("clinic");
  }, []);

  // Leave the devices off while a first-time visitor reads the provider terms.
  const startLive = async (source: Source) => {
    setProblem("");
    try {
      await terms();
      setView({ at: "live", source });
    } catch (e) {
      setup.setAgreed(false);
      setProblem(e instanceof Error ? e.message : "Live mode did not start.");
    }
  };
  const readLiveRecording = async (file: Blob, marks: Moment[]) => {
    const session = await check(file, scene);
    scrollTo(0, 0);
    setView({ at: "result", session, marks });
  };
  const cards = <button className="btn" onClick={() => { setup.setAgreed(false); setProblem(""); setView({ at: "cards" }); }}>Ask without recording</button>;
  if (view.at === "live") return <Live discreet={discreet} pace={pace} startQuiet={quiet} way={way} source={view.source} points={sessionPoints} onEnd={readLiveRecording} onExit={back} />;
  return (
    <>
      <Bar>{view.at !== "start" && view.at !== "busy" && <button className="btn small" onClick={back}><Icon name="back" /> Back</button>}</Bar>
      <main id="main" className="app">
        {view.at === "cards" && <><h1 className="sr">Communication cards</h1><PrivateCards /></>}
        {problem && <p className="bad" role="alert">{problem}</p>}
        {view.at === "busy" && <div className="busy" role="status"><Mark busy /><h1>{view.label}</h1></div>}
        {view.at === "result" && <Result key={view.session.title + view.session.video} session={view.session} initialMarks={view.marks} points={view.session.avatar ? [] : sessionPoints} onBack={back} />}
        {view.at === "interpret" && <Interpret sample={view.sample} run={run} />}
        {view.at === "consent" && (
          <>
            <header><h1>Before you go live</h1><p className="lead">{way === "to-asl" ? "Point the camera at your interpreter, or share the browser tab with your call. Pin the interpreter so they fill the tab." : "Point the camera at yourself."} We hear the room or the call.</p></header>
            <div className="panel narrow">
              {!open && <p role="status">Live reading is closed until midnight UTC, because today’s share of the Sign-Speak credit is used up. The samples still work.</p>}
              <label className="field"><span>When a detail may have changed</span>
                <select value={quiet ? "later" : "now"} onChange={(e) => setQuiet(e.target.value === "later")}>
                  <option value="now">Alert me right away</option>
                  <option value="later">Keep alerts for later</option>
                </select>
              </label>
              <p className="note">You can mark any moment for replay. Keeping alerts for later turns off the gold screen, vibrations and word notifications. Connection warnings stay visible.</p>
              {way === "to-asl" && <>
                <label className="field"><span>Time for the interpreter to catch up</span>
                  <select aria-describedby="pace-help" value={pace} onChange={e => setPace(e.target.value as Pace)}>
                    <option value="adaptive">Adaptive · 5 to 9 seconds</option>
                    <option value="standard">Always wait 9 seconds</option>
                    <option value="extra">Give me 12 seconds</option>
                  </select>
                </label>
                <p className="note" id="pace-help">{pace === "adaptive"
                  ? "We can check a missing weekday early if the signing has moved on. Other details wait 9 seconds."
                  : "Early checks are off. A longer wait gives the interpreter more time, but you may need to ask later."} The wait starts when the speech text arrives. Comparing takes extra time.</p>
              </>}
              <label className="field"><span>Watch and Android notifications</span>
                <select value={discreet ? "private" : "detail"} aria-describedby="notification-help"
                  onChange={e => setDiscreet(e.target.value === "private")}>
                  <option value="detail">Show the detail and context</option>
                  <option value="private">Hide conversation words</option>
                </select>
              </label>
              <p className="note" id="notification-help">{discreet
                ? "You can still feel the buzz. Look at the live page for the words. Anyone who sees that page can read them. Choose this again after reloading."
                : "Anyone who sees your watch or notification may read part of the conversation."} Held alerts stay silent.</p>
              <Setup {...setup} live />
              <div className="row">
                <button className="btn main" disabled={!agreed || !open} onClick={() => void startLive("camera")}><Icon name="camera" /> Use the camera</button>
                {way === "to-asl" && "getDisplayMedia" in (navigator.mediaDevices ?? {}) && <button className="btn" disabled={!agreed || !open} onClick={() => void startLive("tab")}><Icon name="live" /> Use my call tab</button>}
              </div>
              {cards}
              <WatchLink />
              {way === "to-asl" && <p className="note">Made for Google Meet, Zoom or Teams open in a browser tab. Use Chrome or Edge on a computer, and turn on “Also share tab audio”.</p>}
            </div>
          </>
        )}
        {view.at === "record" && (
          <>
            <header><h1>Record or upload</h1><p className="lead">{way === "to-asl" ? "The interpreter’s hands and face need to be in the picture, and the speaker needs to be heard." : "Your hands and face need to be in the picture, and the interpreter needs to be heard."}</p></header>
            {!agreed && cards}
            <div className="split">
              <div className="panel">
                <Setup {...setup} />
                {agreed && <Capture video audio back={way === "to-asl"} label="Start recording" onDone={recorded} />}
              </div>
              <div className="panel">
                <h2>Use a video you have</h2>
                <p>Include signing and voice in one file, up to 3 minutes and 50 MB. Choosing a video opens a local preview.</p>
                {selected ? !agreed ? <p>A shared video is waiting on this device.</p> :
                  selected.size > 50 * 1024 * 1024 || !selected.size ? (
                    <>
                      <p role="alert">{selected.size ? "That file is over 50 MB." : "That file is empty."} Choose another video.</p>
                      <button className="btn" onClick={() => setSelected(null)}>Remove video</button>
                    </>
                  ) : <LocalReview clip={selected} video selected onDone={recorded} onDiscard={() => setSelected(null)} />
                  : <label className="field">
                    <span>Choose a video</span>
                    <input type="file" accept="video/*" disabled={!agreed} onChange={(e) => setSelected(e.target.files?.[0] ?? null)} />
                  </label>}
                {!agreed && <p className="note">First say that everyone agreed.</p>}
              </div>
            </div>
          </>
        )}
        {view.at === "start" && (
          <>
            <header><h1>What do you want to check?</h1></header>
            <fieldset className="switch">
              <legend className="sr">Which half of the conversation</legend>
              {([["to-asl", "What was said to me", "Someone speaks, and an interpreter signs it to you."], ["to-voice", "What was said for me", "You sign, and an interpreter speaks for you."]] as const).map(([value, name, about]) => (
                <label key={value}><input type="radio" name="way" checked={way === value} onChange={() => setWay(value)} /><strong>{name}</strong><span>{about}</span></label>
              ))}
            </fieldset>
            <div className="ways">
              <Go icon="live" name="Go live" about="Eyes on the person signing. The screen changes only when something needs you." onClick={() => setView({ at: "consent" })} />
              <Go icon="camera" name="Record or upload" about="Check a conversation after it happened." onClick={() => setView({ at: "record" })} />
              {way === "to-asl"
                ? <Go icon="edit" name="Try it alone" about="Change what a speaker says, and see what we raise. No camera needed." onClick={() => location.assign("/#try")} />
                : <Go icon="mic" name="Try it alone" about="An avatar signs, and you are the interpreter. No camera needed." onClick={() => interpret("clinic")} />}
            </div>
            {cards}
            <section className="block">
              <h2>{way === "to-asl" ? "Open the sample" : "Open a sample"}</h2>
              <p className="note">Real results from the Sign-Speak API. The signers are avatars, so no one’s private words are used.</p>
              <div className="samples">
                {SAMPLES.filter((s) => s.way === way).map((s) => (
                  <div key={s.id}>
                    <button className="sample" onClick={() => openSample(s.id)}><img src={`/samples/${s.id}.webp`} alt="" loading="lazy" /><strong>{s.title}</strong><span>{s.about}</span></button>
                    <button className="btn small" onClick={() => readSample(s.id)}>Read it live now</button>
                  </div>
                ))}
              </div>
            </section>
            {way === "to-voice" && <PointsEditor points={points} change={(p) => { setPoints(p); savePoints(p); }} />}
          </>
        )}
      </main>
    </>
  );
}

const Go = ({ icon, name, about, onClick }: { icon: IconName; name: string; about: string; onClick: () => void }) => (
  <button className="way" onClick={onClick}><Icon name={icon} /><strong>{name}</strong><span>{about}</span></button>
);

type SetupProps = {
  scene: Scene; setScene: (s: Scene) => void;
  agreed: boolean; setAgreed: (v: boolean) => void;
  points: string[]; includePoints: boolean; setIncludePoints: (v: boolean) => void;
  live?: boolean;
};
function Setup({ scene, setScene, agreed, setAgreed, points, includePoints, setIncludePoints, live }: SetupProps) {
  return (
    <>
      <label className="field"><span>Where are you?</span>
        <select value={scene} onChange={(e) => setScene(e.target.value as Scene)}>{Object.entries(SCENES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>
      </label>
      <label className="tick"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>Everyone here agreed to be recorded, the interpreter too. <span className="dim">{live ? "Sign-Speak receives live video and audio for up to 3 minutes. The demo allows up to 6 live starts per network address each day, resetting at midnight UTC. When you stop, choose whether to discard the local recording or upload it for review." : "Camera recordings and selected videos stay on this device until you choose to upload to Sign-Speak. We request deletion after reading it."} Sign-Speak may keep what it receives and use it to improve its AI. A language model at Sarvam or Cloudflare compares the two texts.</span></span>
      </label>
      {points.length > 0 && (
        <label className="tick">
          <input type="checkbox" disabled={!agreed} checked={includePoints} onChange={(e) => setIncludePoints(e.target.checked)} />
          <span>Include my saved key points this time ({points.length}). <span className="dim">Optional. Sarvam or Cloudflare will compare them with what was voiced.</span></span>
        </label>
      )}
      <InAsl clip="consent" label="Watch this in ASL" />
    </>
  );
}

/** The watch app shows a code. Typing it here sends the alerts to that watch as well. */
function WatchLink() {
  const [code, setCode] = useState("");
  const [linked, setLinked] = useState(!!watchCode());
  const [note, setNote] = useState("");
  useEffect(() => {
    if (linked) void tell(null).then((on) => {
      if (!watchCode()) { setLinked(false); setNote("The old code has ended. Type the one your watch shows now."); }
      else if (!on) setNote("Your watch is not listening. Open As Signed on it.");
    });
  }, []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setNote("Looking for the watch");
    link(code).then(() => { setLinked(true); setNote(""); }, (e: Error) => setNote(e.message));
  };
  return (
    <details className="more" open={linked || !!note || undefined}>
      <summary>Show alerts on a watch too</summary>
      {linked ? (
        <div className="row"><p role="status">Your watch is linked.</p><button className="btn small" onClick={() => { unlink(); setLinked(false); setNote(""); }}>Unlink</button></div>
      ) : (
        <form className="row" onSubmit={submit}>
          <label className="field"><span>The code on your watch</span><input type="text" value={code} onChange={(e) => setCode(e.target.value)} maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} /></label>
          <button className="btn">Link the watch</button>
        </form>
      )}
      {note && <p role="status">{note}</p>}
      <p className="note">For watches with Wear OS and the As Signed watch app. Each alert passes through our server, which keeps it in memory only until it is taken off your screen.</p>
    </details>
  );
}

function PointsEditor({ points, change }: { points: string[]; change: (p: string[]) => void }) {
  const [text, setText] = useState("");
  return (
    <section className="block">
      <h2>Key points</h2>
      <p>Before you go, write what must be said. We then check that each point was voiced. Your own words are the truth here, so our reading of your signing cannot get in the way.</p>
      <InAsl clip="points" label="Watch this in ASL" />
      <ul className="points">
        {points.map((p, i) => (
          <li key={i}><Icon name="dot" /><span>{p}</span><button className="icon-btn" aria-label={`Remove: ${p}`} onClick={() => change(points.filter((_, j) => j !== i))}><Icon name="bin" /></button></li>
        ))}
      </ul>
      <form style={{ display: "flex", gap: 10, maxWidth: 760, flexWrap: "wrap" }} onSubmit={(e) => { e.preventDefault(); if (text.trim() && points.length < 8) { change([...points, text.trim()]); setText(""); } }}>
        <label className="sr" htmlFor="point">A key point</label>
        <span className="field" style={{ flex: "1 1 300px" }}><input id="point" type="text" maxLength={160} value={text} onChange={(e) => setText(e.target.value)} placeholder="I am allergic to peanuts" /></span>
        <button className="btn" disabled={!text.trim() || points.length >= 8}>Add</button>
      </form>
      <p className="note">Save up to 8 on this device. Choose whether to send them for comparison each time. Samples never use them.</p>
    </section>
  );
}
