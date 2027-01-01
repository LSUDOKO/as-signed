import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { joined } from "../../shared/compare";
import type { Compared, Line, Seg, Way } from "../../shared/types";
import { compareSides, toAsl } from "../api";
import { phone, stayAwake } from "../phone";
import { BLANK, Icon, Mark } from "../ui";
import { tell } from "../watch";
import { mediaProblem } from "./Capture";
import { Avatar } from "./Avatar";
import { RoomCard, why } from "./Lines";
import { arrivedLate, backoff, earlyDay, faint, LAG, LAG_ASL, oncePerSentence, PATIENCE, openLive, readAs, ready, SETTLE, since } from "./live";
import { Points } from "./Result";
import { Recap } from "./Recap";
import { Tally } from "./Tally";
import { bookmark, clock, noteGap, toggleQuestion, type Moment } from "./moments";
import { askFor } from "./review";
import { recording } from "./webm";

export type Source = "camera" | "tab";
type Floating = { requestWindow(o: { width: number; height: number }): Promise<Window> };
const floating = (window as { documentPictureInPicture?: Floating }).documentPictureInPicture;

const ENDED: Record<string, string> = {
  hung_up: "The live session reached its 3 minute limit.",
  quota_exceeded: "The Sign-Speak credit for this demo is used up.",
  waiting_timeout: "The queue is too long right now. Please try later, or record instead.",
  network: "The connection was lost.",
};

const WEAK = "We cannot see the signing well enough to check it, so we raise nothing for now.";
const VIDEO = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } };
async function capture(way: Way, source: Source): Promise<MediaStream> {
  if (source === "camera") return navigator.mediaDevices.getUserMedia({ video: { ...VIDEO, facingMode: way === "to-asl" ? "environment" : "user" }, audio: true });
  const options = { video: { width: { max: 960 }, height: { max: 720 }, frameRate: { ideal: 30 }, displaySurface: "browser" }, audio: true, monitorTypeSurfaces: "exclude", selfBrowserSurface: "exclude" };
  const stream = await navigator.mediaDevices.getDisplayMedia(options as DisplayMediaStreamOptions).catch(() => { throw new Error("No call was shared. Go back and choose the tab with your call."); });
  // One tab only. A whole screen or window could show private things, so it is refused before anything is sent.
  if (stream.getVideoTracks()[0]?.getSettings().displaySurface !== "browser") {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error("That was a whole screen or window, so we sent nothing. Go back and choose only the tab with your call.");
  }
  // Browsers treat a shared tab like slides and drop frames to keep it sharp. Signing needs the frames.
  stream.getVideoTracks()[0]!.contentHint = "motion";
  if (stream.getAudioTracks().length) return stream;
  stream.getTracks().forEach((t) => t.stop());
  throw new Error("The tab came without its sound. Go back, choose the tab again and turn on “Also share tab audio”.");
}

/** The few words that go on the screen, in a size you notice from the corner of your eye. */
const headOf = (l: Line, asl: boolean) => (asl ? l.voicedKey || l.voiced : l.signedKey || l.signed);

/** What was said aloud lately, newest first, for someone who looked away. Any line can be signed by an avatar. */
function Said({ lines }: { lines: Seg[] }) {
  const [clip, setClip] = useState<{ id: string; url?: string; bad?: string }>({ id: "" });
  const sign = (l: Seg) => { setClip({ id: l.id }); toAsl(l.text).then((url) => setClip({ id: l.id, url }), (e: Error) => setClip({ id: l.id, bad: e.message })); };
  return (
    <>
      <ul className="last" aria-label="Said aloud, newest first">
        {lines.length ? lines.map((l) => (
          <li key={l.id}><span>{l.text}{clip.id === l.id && clip.bad && <small role="alert"><br />{clip.bad}</small>}</span>
            <button className="btn small" disabled={clip.id === l.id && !clip.bad} onClick={() => sign(l)}><Icon name="hands" /> {clip.id === l.id && !clip.bad ? (clip.url ? "Signing" : "About 20 seconds") : "See it in ASL"}</button></li>
        )) : <li>Nothing was said yet.</li>}
      </ul>
      {clip.url && <video className="clip" src={clip.url} poster={BLANK} autoPlay loop muted playsInline aria-label="An avatar signs the line you chose" />}
    </>
  );
}

/** Eyes stay on the person signing. The whole screen changes only when a line needs a check. */
export type Pace = "adaptive" | "standard" | "extra";

export function Live({ discreet, pace, way, source, points, onEnd, onExit, startQuiet }: { discreet: boolean; pace: Pace; startQuiet: boolean; way: Way; source: Source; points: string[]; onEnd: (recording: Blob, marks: Moment[]) => Promise<void>; onExit: () => void }) {
  const asl = way === "to-asl";
  const view = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"start" | "queue" | "on" | "off">("start");
  const [note, setNote] = useState(source === "tab" ? "Choose the tab with your call" : "Opening the camera");
  const [signing, setSigning] = useState(false);
  const [partial, setPartial] = useState({ signed: "", voiced: "" });
  const [voiced, setVoiced] = useState<Seg[]>([]);
  const [alerts, setAlerts] = useState<Line[]>([]);
  const [quiet, setQuiet] = useState(startQuiet);
  // Recognition callbacks outlive renders. Always honor the current notification preference.
  const quietNow = useRef(startQuiet);
  // Consecutive private alerts need distinct payloads for the watch. A
  // heartbeat for the same alert must not cause another vibration.
  const alertNumber = useRef(1);
  const alert = quiet ? undefined : alerts[0];
  const [marked, setMarked] = useState<number | null>(null);
  const started = useRef(0);
  const moments = useRef<Moment[]>([]);
  const [summary, setSummary] = useState<{ seconds: number; flags: number } | null>(null);
  const [recap, setRecap] = useState<Moment[]>([]);
  /** Probably our own misreading. It is said quietly, without a buzz or a yellow screen. */
  const [maybe, setMaybe] = useState<Line | null>(null);
  const [avatar, setAvatar] = useState<{ of?: Line; url?: string; bad?: string }>({});
  const [asking, setAsking] = useState<Line | null>(null);
  const [copied, setCopied] = useState<Line | null>(null);
  const [unseen, setUnseen] = useState(false);
  const [unheard, setUnheard] = useState(false);
  /** The last things said aloud, for someone who looked away. */
  const [recent, setRecent] = useState(false);
  const [pip, setPip] = useState<Window | null>(null);
  const all = useRef({ signed: [] as Seg[], voiced: [] as Seg[] });
  /** Signing that is still being read. It counts as seen, or a number that has not locked yet would raise a false alarm. */
  const draft = useRef("");
  const shown = useRef(new Set<string>());
  const stop = useRef<() => void>(onExit);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [review, setReview] = useState<Blob | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [trouble, setTrouble] = useState(false);
  /** Until when the picture was too weak to judge anything. An interpreter signs a few seconds behind, so it lasts a little longer. */
  const weakUntil = useRef(0);
  const [weak, setWeak] = useState(false);
  /** False when a linked watch is not listening. */
  const [wrist, setWrist] = useState(true);

  useEffect(() => {
    let gone = false;
    const controller = new AbortController();
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    const parts: Blob[] = [];
    let checking = false;
    let connecting: ReturnType<typeof setTimeout> | undefined;
    let began = 0;
    let connectedAt = 0;

    const raise = (line: Line, uncertain = false) => {
      // Live timestamps measure arrival, not where the sign began. Include context on both sides.
      const at = Date.now() / 1000;
      const stamps = [
        ...all.current.signed.filter((s) => (line.signedIds ?? [line.signedId]).includes(s.id)),
        ...all.current.voiced.filter((s) => line.voicedIds.includes(s.id)),
      ].map((s) => s.start);
      const start = Math.min(at - Math.max(LAG, LAG_ASL), ...stamps) - began / 1000 - 5;
      moments.current.push({ kind: "alert", at: at - began / 1000, line, start: Math.max(0, start), end: at - began / 1000 + 1 });
      if (uncertain) return setMaybe(line);
      setAlerts((a) => [...a, line]);
      if (quietNow.current) return;
      if (phone && discreet) phone.alert("Check a detail", "Open As Signed to review it.");
      else if (phone) phone.alert(headOf(line, asl), asl ? `Said aloud, not seen signed: “${line.voiced}”` : why(line));
      else navigator.vibrate?.([200, 100, 200]);
    };
    const waitForSigning = asl && pace === "extra" ? 12 : LAG_ASL;
    const triedEarly = new Set<string>();
    /** Lines that were read a second time because something new arrived during the first check. Never a third time. */
    const readAgain = new Set<string>();
    let failures = 0;
    let retryAt = 0;
    /** One comparison at a time. One that never answers must not silence every later alert. */
    const check = async (signed: Seg[], voiced: Seg[]): Promise<Compared> => {
      const one = new AbortController();
      const give = () => one.abort();
      const patience = setTimeout(give, PATIENCE * 1000);
      controller.signal.addEventListener("abort", give);
      checking = true;
      const r = await compareSides(signed, voiced, way, one.signal, true);
      checking = false;
      clearTimeout(patience);
      controller.signal.removeEventListener("abort", give);
      if (gone) return r;
      failures = r.ok ? 0 : failures + 1;
      if (!r.ok) retryAt = Date.now() / 1000 + backoff(failures);
      setTrouble(!r.ok);
      return r;
    };
    const drafted = (at: number): Seg[] => draft.current ? [{ id: "draft", start: at, end: at, text: draft.current }] : [];
    const checkSpeech = async () => {
      const now = Date.now() / 1000;
      const key = (s: Seg) => s.id + s.text;
      const speech = joined(all.current.voiced);
      const pending = speech.filter(s => s.end >= began / 1000 + SETTLE && !shown.current.has(key(s)));
      const due = pending.filter(s => now - s.end >= waitForSigning).slice(-6);
      if (weakUntil.current > now) return due.forEach(s => shown.current.add(key(s)));
      if (checking || now < retryAt) return;
      // Give overdue lines priority. Try at most one early request per sentence.
      let day: string | undefined;
      if (!due.length && pace === "adaptive") {
        for (const s of pending) {
          if (triedEarly.has(key(s))) continue;
          day = earlyDay(s, speech[speech.indexOf(s) + 1], all.current.signed, draft.current, now);
          if (day) { triedEarly.add(key(s)); due.push(s); break; }
        }
      }
      if (!due.length) return;
      // Nobody signing in the picture is a camera problem, not a missing fact.
      const nearby = since(all.current.signed, due);
      setUnseen(!nearby.length);
      if (!nearby.length) return;
      const sent = [...nearby, ...drafted(now)];
      const r = await check(sent, due);
      if (gone || !r.ok) return;
      if (day) {
        // A late sign or a revised draft can resolve the question in flight.
        // Other findings still get the usual nine-second window.
        const s = due[0]!;
        const next = speech[speech.indexOf(s) + 1];
        const alerts = oncePerSentence(r.lines);
        if (weakUntil.current > Date.now() / 1000 || alerts.length !== 1 ||
            alerts[0]!.voicedKey.toLowerCase() !== day ||
            earlyDay(s, next, all.current.signed, draft.current, now) !== day) return;
      }
      // The missing word may have been signed while we asked. Read that sentence once more before interrupting anyone.
      const seen = [...since(all.current.signed, due), ...drafted(now)];
      const raised = oncePerSentence(r.lines);
      const again = due.filter((s) => !readAgain.has(key(s)) && raised.some((l) => l.voicedIds.includes(s.id) && arrivedLate(l, sent, seen)));
      again.forEach((s) => readAgain.add(key(s)));
      due.forEach((s) => { if (!again.includes(s)) shown.current.add(key(s)); });
      // The connection can fail while the comparison runs. Then the signing was cut short before we knew it.
      if (weakUntil.current > Date.now() / 1000) return;
      for (const l of raised) if (!again.some((s) => l.voicedIds.includes(s.id))) raise(l, faint(l));
    };
    let heard = -1;
    const checkSigning = async () => {
      const now = Date.now() / 1000;
      const open = all.current.signed.filter((s) => !shown.current.has(s.id)).slice(-6);
      // Ask again only when something new was said, or when a line has waited long enough.
      const due = open.some((s) => now - s.end > LAG);
      // Signing with no voice at all: the interpreter may be silent, or out of reach of the microphone.
      setUnheard(due && !all.current.voiced.length);
      if (weakUntil.current > now) return open.forEach((s) => shown.current.add(s.id));
      if (checking || now < retryAt || !open.length || !all.current.voiced.length || (heard === all.current.voiced.length && !due)) return;
      heard = all.current.voiced.length;
      const r = await check(open, all.current.voiced.slice(-12));
      if (gone) return;
      if (!r.ok) { heard = -1; return; }
      if (weakUntil.current > Date.now() / 1000) return open.forEach((s) => shown.current.add(s.id));
      for (const s of open) {
        const lines = r.lines.filter((l) => l.signedId === s.id);
        const next = lines.map((l) => ready(l.near ? "missing" : l.kind, now - s.end));
        if (next.includes("wait")) continue;
        // Something was voiced while we asked. Hear it once before saying that a line was not voiced.
        if (all.current.voiced.length > heard && !readAgain.has(s.id) && lines.some((l) => l.near || l.kind === "missing")) { readAgain.add(s.id); continue; }
        shown.current.add(s.id);
        const at = next.indexOf("show");
        if (at >= 0) raise(lines[at]!);
      }
    };
    const timer = setInterval(() => {
      if (gone || !began) return;
      setWeak(weakUntil.current > Date.now() / 1000);
      void (asl ? checkSpeech : checkSigning)();
    }, asl ? 250 : 2000);

    // The browser's Stop sharing button, a failed connection and a manual stop all
    // release the devices immediately. A second upload always needs its own click.
    const release = () => {
      gone = true;
      clearInterval(timer);
      clearTimeout(connecting);
      controller.abort();
      if (recorder?.state === "recording") recorder.stop();
      stream?.getTracks().forEach((t) => t.stop());
      if (view.current) view.current.srcObject = null;
    };
    const finish = (message: string) => {
      if (gone) return;
      release();
      setAlerts([]);
      setAsking(null);
      setPip(null);
      if (began) setSummary({
        seconds: Math.floor((performance.now() - connectedAt) / 1000),
        flags: moments.current.filter(m => m.line).length,
      });
      setRecap([...moments.current]);
      setPhase("off");
      setNote(message);
      setPreparing(!!began);
    };
    const leave = () => finish("You left the live session.");
    addEventListener("pagehide", leave);
    void (async () => {
      try {
        stream = await capture(way, source);
      } catch (e) { return finish(source === "tab" ? (e as Error).message : mediaProblem(e)); }
      if (gone) return stream.getTracks().forEach((t) => t.stop());
      if (view.current) view.current.srcObject = stream;
      setNote("Connecting to Sign-Speak");
      // The server session limit starts after negotiation. Cover setup stalls separately.
      connecting = setTimeout(() => finish("Could not connect in 30 seconds. Capture stopped. Close and try again."), 30_000);
      try {
        recorder = new MediaRecorder(stream, { videoBitsPerSecond: 1_200_000 });
      } catch { return finish("This browser cannot record a live session. Try a different browser."); }
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = async () => {
        finish("The recording stopped.");
        try {
          const file = await recording(parts, recorder!.mimeType, Date.now() - began);
          if (!file.size) throw new Error();
          setReview(file);
        } catch { setNote("Live session ended. No recording is available."); }
        finally { setPreparing(false); }
      };
      stop.current = () => finish("Live session ended");
      for (const track of stream.getTracks()) track.onended = () => finish(source === "tab" ? "Tab sharing stopped" : "The camera or microphone stopped");
      try {
        await openLive(stream, way, (e) => {
          if (gone) return;
          if (e.type === "queue" || e.type === "on") clearTimeout(connecting);
          if (e.type === "queue") { setPhase("queue"); setNote(e.position ? `You are number ${e.position} in the queue` : "Waiting for a free place"); }
          if (e.type === "on") {
            try { recorder!.start(1000); }
            catch { return finish("The recording could not start. Try a different browser."); }
            connectedAt = performance.now();
            began = Date.now();
            started.current = began;
            setPhase("on");
          }
          if (e.type === "weak" && began) {
            noteGap(moments.current, (Date.now() - began) / 1000, waitForSigning);
            // Silence would look like "all is well", so a phone buzzes once.
            if (!quietNow.current && weakUntil.current < Date.now() / 1000) { if (phone) phone.alert("Weak connection", WEAK); else navigator.vibrate?.(400); }
            weakUntil.current = Date.now() / 1000 + waitForSigning;
          }
          if (e.type === "signing") setSigning(e.on);
          if (e.type === "partial" && e.side === "signed") draft.current = e.text;
          if (e.type === "partial") setPartial((p) => ({ ...p, [e.side]: e.text }));
          if (e.type === "final") {
            all.current[e.side].push(...e.segs);
            if (!asl || e.side === "voiced") setPartial((p) => ({ ...p, [e.side]: e.segs.map((s) => s.text).join(" ") || p[e.side] }));
            if (e.side === "voiced") setVoiced([...all.current.voiced]);
            else setUnseen(false);
          }
          if (e.type === "end") finish(ENDED[e.reason] ?? "The live session ended.");
        }, controller.signal);
      } catch (e) { finish(e instanceof Error ? e.message : "Live mode did not start."); }
    })();
    return () => {
      removeEventListener("pagehide", leave);
      if (recorder) recorder.onstop = null;
      release();
    };
  }, []);
  useEffect(() => { if (phase === "on") return stayAwake(); }, [phase]);
  // A linked watch always shows what this screen shows.
  useEffect(() => {
    const word = phase !== "on" ? null
      : alert && discreet ? { about: "As Signed", title: "Check a detail", text: `Alert ${alertNumber.current}. Open the live page.` }
      : alert ? { about: asl ? "Said aloud. We did not see it signed." : why(alert), title: headOf(alert, asl), text: asl ? `“${alert.voiced}”` : alert.voicedKey || alert.voiced || "Not voiced yet" }
      : quiet ? { quiet: true, about: "Live now", title: weak ? "Weak connection" : "Alerts held", text: weak ? WEAK : "Review on your device when ready." }
      : weak ? { about: "We raise nothing for now.", title: "Weak connection", text: "We cannot see the signing well enough." }
      : { quiet: true, about: "Live now", title: asl ? "Eyes on your interpreter" : "Watching and listening", text: "This watch buzzes when we catch something. We can miss things." };
    const say = () => void tell(word).then(setWrist);
    say();
    if (!word) return;
    // Repeated, so that the watch knows we are still here, and we know that the watch is.
    const again = setInterval(say, 20_000);
    return () => clearInterval(again);
  }, [phase, alert, weak, quiet, discreet]);
  // Without this, a watch would look as if we were still watching after the page is closed.
  useEffect(() => {
    const end = () => void tell(null);
    addEventListener("pagehide", end);
    return () => { removeEventListener("pagehide", end); end(); };
  }, []);
  useEffect(() => () => pip?.close(), [pip]);

  /** A small window that stays on top of the call, so nobody has to leave it. */
  const float = async () => {
    const w = await floating!.requestWindow({ width: 440, height: 400 });
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((s) => w.document.head.appendChild(s.cloneNode(true)));
    w.document.documentElement.lang = "en";
    w.document.title = "As Signed";
    w.addEventListener("pagehide", () => setPip(null));
    setPip(w);
  };
  const sign = (line: Line) => {
    setAvatar({ of: line });
    toAsl(line.voiced).then((url) => setAvatar({ of: line, url }), (e: Error) => setAvatar({ of: line, bad: e.message }));
  };
  /** In a room the words go on a card. In a call they go into the chat. */
  const ask = async (line: Line) => {
    if (source === "camera") { setPip(null); return setAsking(line); }
    try {
      await (pip ?? window).navigator.clipboard.writeText(askFor(line));
      setCopied(line);
    } catch {
      setPip(null);
      setAsking(line);
    }
  };
  const next = () => { alertNumber.current++; phone?.quiet(); setAsking(null); setAlerts((a) => a.slice(1)); };
  const keepQuestion = (line: Line) => {
    const moment = moments.current.find(m => m.line === line);
    if (!moment?.line) return;
    moment.kind = "question";
    if (line === maybe) setMaybe(null);
    else next();
  };
  const upload = async (file: Blob) => {
    setUploading(true);
    setUploadError("");
    try {
      // A second reading may disagree with the live one. Keep the user's marks and connection gaps separate.
      await onEnd(file, recap.filter((m) => m.kind !== "alert"));
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "We could not read the recording.");
      setUploading(false);
    }
  };
  const toggleQuiet = () => {
    quietNow.current = !quiet;
    setQuiet(!quiet);
    if (!quiet) { phone?.quiet(); navigator.vibrate?.(0); }
  };
  const mark = () => {
    const at = Math.max(0, (Date.now() - started.current) / 1000);
    if (marked !== null && at - marked < 0.5) return;
    moments.current.push(bookmark(at));
    setMarked(at);
  };
  const mine = avatar.of === alert ? avatar : {};
  const head = alert && headOf(alert, asl);
  const said = joined(voiced).slice(-6).reverse();

  const screen = (
    <div className={`live ${alert ? "alert" : ""} ${pip ? "float" : ""} ${phase === "off" ? "ended" : ""}`}>
      <div className="now" key={alert ? "alert" : phase}>
        {phase !== "on" ? (
          <>
            <Mark busy={phase !== "off" || preparing} width="110" />
            <h1 className="big long">{note}</h1>
            {phase === "off" && summary && <p className="lead">
              Time live on this device: {clock(summary.seconds)}. Details flagged for review: {summary.flags}.
              {" "}Includes held and uncertain flags. Only you can say which were right.
            </p>}
            {preparing && <p role="status">Finishing the recording on this device…</p>}
            {phase === "off" && recap.length > 0 && <Recap onResolve={uploading ? undefined : (m, reply) => setRecap(all => toggleQuestion(all, m, reply))} moments={recap} file={review} way={way} />}
            {phase === "off" && summary && <Tally moments={recap} seconds={summary.seconds} way={way} />}
            {uploadError && <p role="alert" className="bad">{uploadError}</p>}
            {uploading ? <p role="status">Sign-Speak is reading the recording. Your local replay is still available.</p> :
              review && <p className="lead">Upload to Sign-Speak for a fresh comparison, or discard the recording. Your questions, bookmarks and weak video markers carry over to a new comparison. Discarding cannot recall what was sent live.</p>}
          </>
        ) : alert && head ? (
          <>
            <p role="alert" className="lead">{asl ? "Said aloud. We did not see it signed." : why(alert)}</p>
            <p className={`big ${head.length > 14 ? "long" : ""}`}>{head}</p>
            {asl ? <div className="lead"><p>“{alert.voiced}”</p><p>{alert.signed ? <>We read the signing as: “{readAs(alert)}”. You saw it, so you decide.</> : "We read no signing that matches."}</p></div> : <div className="lead"><p>We read your signing as “{alert.signed}”</p><p>{alert.voiced ? `We heard “${alert.voiced}”` : "Not voiced yet"}</p><p>Check the words before you show them.</p></div>}
            {mine.url && <Avatar key={mine.url} url={mine.url} text={alert.voiced} />}
            {mine.bad && <p role="status">{mine.bad}</p>}
            <div className="row">
              {asl && <button className="btn main" onClick={() => void ask(alert)}><Icon name="card" /> {copied === alert ? "Copied. Paste it in the call chat" : "Ask again"}</button>}
              {asl && !mine.url && <button className="btn" disabled={!!mine.of && !mine.bad} onClick={() => sign(alert)}><Icon name="hands" /> {mine.of && !mine.bad ? "Signing it, about 20 seconds" : "See it in ASL"}</button>}
              {!asl && <button className="btn main" onClick={() => void ask(alert)}><Icon name="card" /> Show my correction</button>}
              <button className="btn" onClick={() => keepQuestion(alert)}>I’m not sure · Save for review</button>
              <button className="btn" onClick={next}><Icon name="check" /> I saw it{alerts.length > 1 ? `, ${alerts.length - 1} more` : ""}</button>
            </div>
          </>
        ) : (
          <>
            <h1 className="big long">{weak ? "Weak connection" : asl ? "Keep your eyes on your interpreter" : signing ? "Reading your signing" : "Watching and listening"}</h1>
            {quiet && <p className="holding" role="status">Alerts held for later · {alerts.length} waiting{maybe && " · Check a possible misreading too"}</p>}
            {weak && <p role="status" className="lead">{WEAK} You can check the recording after you stop.</p>}
            {unseen && !weak && <p role="status" className="lead">We hear speech, but we do not see signing yet. {source === "tab" ? "Pin your interpreter in the call so they fill the tab." : "Is your interpreter in the picture?"}</p>}
            {unheard && !weak && <p role="status" className="lead">We read your signing, but we hear no voice yet. Is the interpreter close enough to the microphone?</p>}
            {!wrist && <p role="status">Your watch is not listening. Open As Signed on it. If it shows a code, link it again before the next session.</p>}
            {trouble && <p role="status">We cannot compare the two sides right now. You can check the recording after you stop.</p>}
            {maybe && !quiet && !weak && <p role="status" className="lead">Said aloud: “{maybe.voiced}” We read “{readAs(maybe)}”, but we often misread this one. <button className="btn" onClick={() => keepQuestion(maybe)}>I’m not sure · Save for review</button> <button className="btn" onClick={() => setMaybe(null)}>I saw it</button></p>}
            {asl && !quiet && !weak && !maybe && !unseen && !trouble && <p>A quiet screen is not a promise. We miss some things, so ask when you are not sure.</p>}
            {recent ? <Said lines={said} /> : <div className="caps">
              {(asl ? (["voiced", "signed"] as const) : (["signed", "voiced"] as const)).map((side) => (
                <p key={side}><small>{side === "signed" ? (asl ? "Signed to you" : "Signed") : asl ? "Said aloud" : "Voiced"}</small><br />{partial[side]}</p>
              ))}
              {!asl && <Points points={points} voiced={voiced} live />}
            </div>}
          </>
        )}
      </div>
      <div className="foot">
        {phase === "on" && <>
          {moments.current.some(m => m.kind === "question") && <span role="status">{moments.current.filter(m => m.kind === "question").length} saved for review</span>}
          <button className="btn small" onClick={mark}><Icon name="bookmark" /> Mark this moment</button>
          <span role="status" className={marked === null ? "sr" : ""}>{marked !== null && `Marked at ${clock(marked)}`}</span>
          <button className="btn small" onClick={toggleQuiet}>{quiet ? "Show alerts now" : "Keep alerts for later"}</button>
        </>}
        {phase === "on" ? <button className="btn small" onClick={() => stop.current()}>End session</button> :
          <button className="btn" disabled={uploading} onClick={onExit}>{review || preparing ? "Discard recording" : "Close"}</button>}
        {review && <button className="btn main" disabled={uploading} onClick={() => void upload(review)}><Icon name="upload" /> Upload for review</button>}
        {phase === "on" && asl && !alert && <button className="btn small" aria-pressed={recent} onClick={() => setRecent((r) => !r)}><Icon name="back" /> {recent ? "Close the list" : "What did I miss?"}</button>}
        {phase === "on" && floating && !pip && <button className="btn small" onClick={() => void float().catch(() => {})}>Float over my call</button>}
      </div>
    </div>
  );
  return (
    <>
      {pip ? createPortal(screen, pip.document.body) : screen}
      {pip && <div className="live"><div className="now"><h1 className="big long">As Signed is floating over your call</h1><button className="btn main" onClick={() => setPip(null)}>Bring it back here</button></div></div>}
      {phase !== "off" && <video ref={view} poster={BLANK} className={`me ${asl ? "" : "mirror"}`} autoPlay muted playsInline aria-label={source === "tab" ? "The call we are watching" : "Your camera"} />}
      {phase === "on" && asking && <RoomCard onEnd={() => stop.current()} text={asl ? askFor(asking) : asking.signed} title={asl ? "From the person who is Deaf:" : undefined} onClose={() => setAsking(null)} />}
    </>
  );
}
