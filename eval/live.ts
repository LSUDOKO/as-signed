/**
 * Runs real live sessions with IRIS 5 and keeps every event, so the claims about live mode can be checked.
 * A browser gets the meeting clip as its camera and a spoken track as its microphone. This spends Sign-Speak credit, about 0.3 a session.
 *
 *   bun run build && bunx wrangler dev --port 8788     (in another terminal)
 *   bun eval/live.ts left-out 1                        said "Thursday", never signed
 *   bun eval/live.ts faithful 1                        the same facts on both sides
 */
import { chromium } from "@playwright/test";
import { $ } from "bun";
import { tmpdir } from "node:os";

const kind = process.argv[2] === "faithful" ? "faithful" : "left-out";
const name = `${kind}-${process.argv[3] ?? "1"}`;
const base = process.env.BASE ?? "http://localhost:8788";
const [camera, microphone] = [`${tmpdir()}/as-signed-camera.mjpeg`, `${tmpdir()}/as-signed-${kind}.wav`];
const clip = "public/samples/meeting.mp4";
// Both loop. Two quiet seconds at the end keep the rounds apart.
if (!(await Bun.file(camera).exists())) await $`ffmpeg -y -loglevel error -i ${clip} -vf tpad=stop_mode=clone:stop_duration=2,fps=30 -an -c:v mjpeg -q:v 3 -t 13.5 ${camera}`;
if (!(await Bun.file(microphone).exists())) await $`ffmpeg -y -loglevel error -i ${kind === "faithful" ? "eval/live/faithful.mp3" : clip} -vn -af apad -ac 1 -ar 48000 -t 13.5 ${microphone}`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${camera}`, `--use-file-for-fake-audio-capture=${microphone}`],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const events: { t: number; type: string; text?: string }[] = [];
let start = Date.now();
const at = () => Math.round((Date.now() - start) / 100) / 10;
await page.exposeFunction("keep", (data: string) => {
  const e = JSON.parse(data);
  if (e.type === "session.admitted") start = Date.now();
  if (e.type === "slr.transcript.delta") {
    const text = (e.segments ?? []).map((x: { text: string; status: string }) => (x.status === "final" ? x.text : `(${x.text})`)).slice(-3).join(" | ");
    events.push({ t: at(), type: e.type, text });
  } else if (e.type !== "asr.transcript.delta") events.push({ t: at(), type: e.type, text: e.text });
});
await page.addInitScript(() => {
  localStorage.setItem("as-signed.terms", "yes");
  const open = RTCPeerConnection.prototype.createDataChannel;
  RTCPeerConnection.prototype.createDataChannel = function (...a) {
    const channel = open.apply(this, a);
    Object.assign(window, { connection: this });
    channel.addEventListener("message", (m) => void (window as unknown as { keep(d: string): void }).keep(m.data));
    return channel;
  };
});
await page.goto(`${base}/check?live`);
await page.getByRole("checkbox").check();
await page.getByRole("button", { name: "Use the camera" }).click();
await page.getByRole("heading", { name: "Keep your eyes on your interpreter" }).waitFor({ timeout: 75_000 });
const alert = page.locator(".live.alert");
// A slow computer sends too few frames, and then the test measures the computer and not the reading.
const sent = () => page.evaluate(async () => {
  for (const [, r] of await (window as unknown as { connection: RTCPeerConnection }).connection.getStats()) if (r.type === "outbound-rtp" && r.kind === "video") return { frames: r.framesSent as number, height: r.frameHeight as number, fps: r.framesPerSecond as number, size: `${r.frameWidth}x${r.frameHeight}`, limit: r.qualityLimitationReason as string };
});
const [first, from] = [await sent(), Date.now()];
const picture: { t: number; height?: number; fps?: number; limit?: string; said: boolean }[] = [];
const alerts: { t: number; text: string }[] = [];
/** "2 copies" read as "a copy" is said quietly, without a yellow screen. */
const quiet: { t: number; text: string }[] = [];
// Watch about three rounds of the clip and dismiss each alert, so later ones can appear.
while (at() < 36) {
  if (at() - (picture.at(-1)?.t ?? -3) > 2) { const s = await sent(); picture.push({ t: at(), height: s?.height, fps: s?.fps, limit: s?.limit, said: await page.getByRole("heading", { name: "Weak connection" }).isVisible() }); }
  const note = page.getByText("we often misread this one");
  if (await note.isVisible()) {
    quiet.push({ t: at(), text: await note.innerText() });
    await note.getByRole("button").click();
  }
  if (await alert.isVisible()) {
    alerts.push({ t: at(), text: (await alert.locator(".now").innerText()).replace(/\n+/g, " / ").split(" / Ask again")[0]! });
    await alert.getByRole("button", { name: "I saw it" }).click();
  }
  await page.waitForTimeout(250);
}
const last = await sent();
const video = { fps: Math.round(((last!.frames - first!.frames) / (Date.now() - from)) * 10_000) / 10, size: last!.size, limit: last!.limit };
await browser.close();
const same = events.filter((e, i) => JSON.stringify({ ...e, t: 0 }) !== JSON.stringify({ ...events[i - 1], t: 0 }));
await Bun.write(`eval/live/${name}.json`, JSON.stringify({ kind, date: new Date().toISOString(), watched: at(), video, picture, weak: picture.filter((p) => p.said).length, alerts, quiet, events: same }, null, 1) + "\n");
console.log(name, video, alerts.length ? alerts : "quiet");
