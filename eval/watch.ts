/**
 * Films one real live session on a laptop page together with the watch app in a Wear OS emulator.
 * The page gets the meeting clip as its camera and its microphone. Spends about 0.3 Sign-Speak credits.
 *
 *   adb install the watch app and open it, then:   bun eval/watch.ts
 *   bun eval/watch.ts --word                       no session: only sends one word to the watch, and spends nothing
 */
import { chromium } from "@playwright/test";
import { $ } from "bun";
import { mkdirSync, renameSync } from "node:fs";

const base = process.env.BASE ?? "https://as-signed.adoranto737.workers.dev";
const out = `${process.cwd()}/out`;
mkdirSync(out, { recursive: true });
const start = Date.now();
const log: string[] = [];
const mark = (what: string) => { log.push(`${((Date.now() - start) / 1000).toFixed(1)} ${what}`); console.log(log.at(-1)); };
const shot = async (name: string) => { await Bun.write(`${out}/${name}.png`, await $`adb exec-out screencap -p`.arrayBuffer()); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const screen = async () => { await $`adb shell uiautomator dump /sdcard/ui.xml`.quiet().nothrow(); return $`adb shell cat /sdcard/ui.xml`.quiet().nothrow().text(); };

let code = "";
for (let i = 0; i < 30 && !code; i++) { code = (await screen()).match(/text="([A-Z0-9]{6})"/)?.[1] ?? ""; if (!code) await wait(2000); }
if (!code) { await shot("no-code"); throw new Error("The watch shows no code."); }
mark("the watch shows its code");
await shot("watch-1-code");
await $`adb emu screenrecord start --time-limit 170 --fps 24 ${out}/watch.webm`.nothrow();
mark("watch recording starts");
await wait(3000);

if (process.argv.includes("--word")) {
  const word = { about: "Said aloud. We did not see it signed.", title: "Thursday", text: "“The team meeting moves to Thursday at ten.”" };
  const live = { quiet: true, about: "Live now", title: "Eyes on your interpreter", text: "This watch buzzes when we catch something. We can miss things." };
  const send = (w: unknown) => fetch(`${base}/api/watch/${code}`, { method: "POST", body: JSON.stringify({ word: w }) }).then((r) => r.json());
  mark(JSON.stringify(await send(null))); await wait(2500); await shot("watch-2-linked");
  mark(JSON.stringify(await send(live))); await wait(2500); await shot("watch-2-quiet");
  mark(JSON.stringify(await send(word))); await wait(3000); await shot("watch-3-alert");
  await $`adb shell input tap 227 227`; await wait(2000); await shot("watch-4-seen");
} else {
  const [camera, microphone] = [`${out}/camera.mjpeg`, `${out}/microphone.wav`];
  const clip = "public/samples/meeting.mp4";
  await $`ffmpeg -y -loglevel error -i ${clip} -vf tpad=stop_mode=clone:stop_duration=2,fps=30 -an -c:v mjpeg -q:v 3 -t 13.5 ${camera}`;
  await $`ffmpeg -y -loglevel error -i ${clip} -vn -af apad -ac 1 -ar 48000 -t 13.5 ${microphone}`;
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${camera}`, `--use-file-for-fake-audio-capture=${microphone}`],
  });
  const size = { width: 1280, height: 800 };
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: out, size } });
  await context.addInitScript(() => localStorage.setItem("as-signed.terms", "yes"));
  const page = await context.newPage();
  mark("laptop recording starts");
  await page.goto(`${base}/check?live`);
  await page.getByText("Show alerts on a watch too").click();
  await page.getByLabel("The code on your watch").pressSequentially(code, { delay: 150 });
  await wait(600);
  await page.getByRole("button", { name: "Link the watch" }).click();
  await page.getByText("Your watch is linked.").waitFor();
  mark("linked");
  await wait(1500);
  await shot("watch-2-linked");
  await page.getByRole("checkbox").check();
  await wait(600);
  await page.getByRole("button", { name: "Use the camera" }).click();
  await page.getByRole("heading", { name: "Keep your eyes on your interpreter" }).waitFor({ timeout: 75_000 });
  mark("live");
  await wait(1000);
  await shot("watch-2-quiet");
  const alert = page.locator(".live.alert");
  await alert.waitFor({ timeout: 60_000 }).catch(() => mark("no alert"));
  if (await alert.isVisible()) {
    mark(`alert on the laptop: ${(await alert.locator(".now").innerText()).replace(/\n+/g, " / ").slice(0, 160)}`);
    for (let i = 0; i < 20 && !(await screen()).includes("Tap when you saw it"); i++);
    mark("alert seen on the watch");
    await shot("watch-3-alert");
    await wait(4000);
    await alert.getByRole("button", { name: "I saw it" }).click();
    mark("I saw it");
    await wait(3000);
    await shot("watch-4-seen");
  }
  await page.screenshot({ path: `${out}/laptop-end.png` });
  await context.close();
  renameSync((await page.video()!.path()), `${out}/laptop.webm`);
  await browser.close();
}
await $`adb emu screenrecord stop`.nothrow();
await wait(2000);
await Bun.write(`${out}/times.txt`, log.join("\n") + "\n");
