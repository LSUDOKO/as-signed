import { expect, type Page, test } from "@playwright/test";
import meeting from "../../public/samples/meeting.json" with { type: "json" };

/** What happens between asking for a comparison and getting the answer. Media, recognition and the comparison are simulated. */
const missed = { ok: true, lines: meeting.compared.lines.filter((l) => l.kind !== "same" && l.voicedKey === "Thursday").map((l) => ({ ...l, voicedIds: ["v1"] })) };
const quiet = { ok: true, lines: [] };

async function live(page: Page, way: "to-asl" | "to-voice" = "to-asl") {
  await page.addInitScript(() => {
    localStorage.setItem("as-signed.terms", "yes");
    const w = window as any;
    const channel: any = { send() {} };
    w.calls = [];
    w.dropChannel = () => { channel.onclose?.(); channel.onerror?.(); };
    w.tracks = [];
    w.emit = (e: unknown) => channel.onmessage({ data: JSON.stringify(e) });
    w.Phone = Object.fromEntries(["live", "alert", "quiet", "share"].map((n) => [n, (...a: unknown[]) => w.calls.push([n, ...a])]));
    w.RTCPeerConnection = class {
      iceGatheringState = "complete";
      localDescription = { sdp: "v=0" };
      addTrack(track: MediaStreamTrack) { w.tracks.push(track); return { getParameters: () => ({}), setParameters: async () => {} }; }
      createDataChannel() { return channel; }
      async createOffer() { return {}; }
      async setLocalDescription() {}
      async setRemoteDescription() { setTimeout(() => w.emit({ type: "session.admitted" }), 50); }
      async getStats() { return new Map(); }
      close() {}
    };
  });
  await page.route("**/api/open", (r) => r.fulfill({ json: { open: true } }));
  await page.route(/\/api\/live\?/, (r) => r.fulfill({ json: { call: "c1", iceServers: [] } }));
  await page.route("**/api/live/c1", (r) => r.fulfill({ body: "v=0" }));
  await page.goto(way === "to-voice" ? "/check" : "/check?live");
  if (way === "to-voice") {
    await page.getByRole("radio", { name: /said for me/i }).check({ force: true });
    await page.getByRole("button", { name: /Go live/ }).click();
  } else await page.getByLabel("Time for the interpreter to catch up").selectOption("standard");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("button", { name: "End session" })).toBeVisible();
}
const emit = (page: Page, e: unknown) => page.evaluate((e) => (window as any).emit(e), e);
const alerts = (page: Page) => page.evaluate(() => (window as any).calls.filter((c: unknown[]) => c[0] === "alert").length as number);
const say = (page: Page, id: string, text: string) => emit(page, { type: "asr.transcript.done", item_id: id, text });
const sign = (page: Page, ...texts: string[]) => emit(page, { type: "slr.transcript.delta", segments: texts.map((text, i) => ({ id: `s${i}`, text, status: "final" })) });

test("a day signed while the ordinary check runs is read again before anyone is interrupted", async ({ page }) => {
  const asked: string[] = [];
  await page.route("**/api/compare", async (r) => {
    asked.push(r.request().postData()!);
    if (asked.length === 1) await sign(page, "The team meeting will be at 10:00.", "It is on Thursday.");
    await r.fulfill({ json: asked.length === 1 ? missed : quiet });
  });
  await live(page);
  await page.waitForTimeout(3200);
  await sign(page, "The team meeting will be at 10:00.");
  await say(page, "v1", "The team meeting moves to Thursday at ten.");
  await expect.poll(() => asked.length, { timeout: 14_000 }).toBe(2);
  await page.waitForTimeout(1500);
  expect(asked[1]).toContain("It is on Thursday.");
  expect(await alerts(page)).toBe(0);
  expect(asked).toHaveLength(2);
});

test("a second reading that still disagrees alerts once and never loops", async ({ page }) => {
  let asked = 0;
  await page.route("**/api/compare", async (r) => {
    asked++;
    // Another Thursday turns up during every check, about something else.
    await sign(page, "The team meeting will be at 10:00.", ...Array.from({ length: asked }, (_, i) => `Lunch ${i} is Thursday.`));
    await r.fulfill({ json: missed });
  });
  await live(page);
  await page.waitForTimeout(3200);
  await sign(page, "The team meeting will be at 10:00.");
  await say(page, "v1", "The team meeting moves to Thursday at ten.");
  await expect(page.locator(".live .big")).toHaveText("Thursday", { timeout: 14_000 });
  await page.waitForTimeout(1500);
  expect(await alerts(page)).toBe(1);
  expect(asked).toBe(2);
});

test("a comparison that never answers is given up, said on the screen, and tried again", async ({ page }) => {
  let asked = 0;
  await page.route("**/api/compare", async (r) => {
    if (++asked === 1) return; // Never answered.
    await r.fulfill({ json: missed });
  });
  await live(page);
  await page.waitForTimeout(3200);
  await sign(page, "The team meeting will be at 10:00.");
  await say(page, "v1", "The team meeting moves to Thursday at ten.");
  await expect.poll(() => asked, { timeout: 14_000 }).toBe(1);
  await expect(page.getByText("We cannot compare the two sides right now")).toBeVisible({ timeout: 22_000 });
  await expect(page.locator(".live .big")).toHaveText("Thursday", { timeout: 5_000 });
  expect(asked).toBe(2);
});

test("a failing comparison is asked less and less often", async ({ page }) => {
  let asked = 0;
  await page.route("**/api/compare", (r) => { asked++; return r.fulfill({ status: 503, json: { error: "down" } }); });
  await live(page);
  await page.waitForTimeout(3200);
  await sign(page, "The team meeting will be at 10:00.");
  await say(page, "v1", "The team meeting moves to Thursday at ten.");
  await expect.poll(() => asked, { timeout: 14_000 }).toBe(1);
  await page.waitForTimeout(10_000);
  // After 1, 2 and 4 seconds. Before, this was one request every second.
  expect(asked).toBeGreaterThanOrEqual(3);
  expect(asked).toBeLessThanOrEqual(4);
  await expect(page.getByText("We cannot compare the two sides right now")).toBeVisible();
});

test("a voice that arrives while we check is heard before we say it is missing", async ({ page }) => {
  const line = { id: "l1", signedId: "d1", signed: "I need the offer in writing.", voicedIds: [], voiced: "", kind: "missing", signedKey: "in writing", voicedKey: "" };
  let late = false;
  let raced = 0;
  await page.route("**/api/compare", async (r) => {
    const heard = r.request().postData()!.includes("Please write the offer down");
    if (late && !heard) { raced++; await say(page, "v2", "Please write the offer down."); }
    await r.fulfill({ json: heard ? { ok: true, lines: [{ ...line, kind: "same" }] } : { ok: true, lines: [line] } });
  });
  await live(page, "to-voice");
  await say(page, "v1", "Hello.");
  await emit(page, { type: "slr.transcript.done", segments: [{ id: "d1", text: "I need the offer in writing." }] });
  await page.waitForTimeout(9_000);
  late = true;
  await expect.poll(() => raced, { timeout: 10_000 }).toBe(1);
  await page.waitForTimeout(3500);
  expect(await alerts(page)).toBe(0);
});

test("a lost event channel stops capture once even without a session-ended message", async ({ page }) => {
  const deletes: string[] = [];
  page.on("request", req => { if (req.method() === "DELETE") deletes.push(req.url()); });
  await live(page);
  await page.waitForTimeout(600);
  await page.evaluate(() => (window as any).dropChannel());
  await expect(page.getByRole("button", { name: "End session" })).toHaveCount(0, { timeout: 2000 });
  await expect(page.getByText("The connection was lost.")).toBeVisible();
  await expect.poll(() => deletes.length).toBe(1);
  expect(await page.evaluate(() => (window as any).tracks.map((t: MediaStreamTrack) => t.readyState))).toEqual(["ended", "ended"]);
  await expect(page.getByRole("button", { name: "Discard recording" })).toBeVisible();
});

test("the browser ends live capture at three minutes if the server goes silent", async ({ page }) => {
  await page.clock.install();
  await live(page);
  await page.waitForTimeout(600);
  await page.clock.fastForward(180_000);
  await expect(page.getByText("The live session reached its 3 minute limit.")).toBeVisible();
  await expect(page.getByRole("button", { name: "End session" })).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).tracks.map((t: MediaStreamTrack) => t.readyState))).toEqual(["ended", "ended"]);
});
