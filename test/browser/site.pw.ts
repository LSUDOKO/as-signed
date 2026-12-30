import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import meeting from "../../public/samples/meeting.json" with { type: "json" };

/** Stands in for the connection to Sign-Speak and for the Android app. `emit` plays one server event. */
async function stub(page: Page, compared: unknown) {
  await page.addInitScript(() => {
    localStorage.setItem("as-signed.terms", "yes");
    const w = window as any;
    const channel: any = { send() {} };
    w.calls = [];
    w.emit = (e: unknown) => channel.onmessage({ data: JSON.stringify(e) });
    w.Phone = Object.fromEntries(["live", "alert", "quiet", "share"].map((n) => [n, (...a: unknown[]) => w.calls.push([n, ...a])]));
    w.RTCPeerConnection = class {
      iceGatheringState = "complete";
      localDescription = { sdp: "v=0" };
      addTrack() { return { getParameters: () => ({}), setParameters: async () => {} }; }
      createDataChannel() { return channel; }
      async createOffer() { return {}; }
      async setLocalDescription() {}
      async setRemoteDescription() { setTimeout(() => w.emit({ type: "session.admitted" }), 50); }
      async getStats() { return new Map([["v", w.sent ?? {}]]); }
      close() {}
    };
  });
  await page.route("**/api/open", (r) => r.fulfill({ json: { open: true } }));
  await page.route(/\/api\/live\?/, (r) => r.fulfill({ json: { call: "c1", iceServers: [] } }));
  await page.route("**/api/live/c1", (r) => r.fulfill({ body: "v=0" }));
  await page.route("**/api/compare", (r) => r.fulfill({ json: compared }));
}
const emit = (page: Page, e: unknown) => page.evaluate((e) => (window as any).emit(e), e);
const calls = (page: Page) => page.evaluate(() => (window as any).calls as unknown[][]);
const missed = { ok: true, lines: meeting.compared.lines.filter((l) => l.kind !== "same") };

async function clean(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "no sideways scrolling").toBeLessThanOrEqual(0);
}

test("the first screen shows a missed day, and asking again brings it back", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".giant")).toHaveText("Thursday", { timeout: 20_000 });
  await page.waitForTimeout(1200);
  await clean(page);
  await page.getByRole("button", { name: "Ask again" }).click();
  await expect(page.getByRole("heading", { name: /Now you know the day/ })).toBeVisible({ timeout: 20_000 });
});

test("live: a day that was said and not signed fills the screen and reaches the phone", async ({ page }) => {
  await stub(page, missed);
  await page.goto("/check?live");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Keep your eyes on your interpreter" })).toBeVisible();
  await expect(page.getByText("A quiet screen is not a promise")).toBeVisible();
  // This sentence was already running when the session began, so its signing may have been cut off. It is not judged.
  await emit(page, { type: "asr.transcript.done", item_id: "v0", text: "See you on Tuesday." });
  await page.waitForTimeout(3500);
  const judged = page.waitForRequest("**/api/compare");
  await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s1", text: "The team meeting will be at 10:00.", status: "final" }] });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The team meeting moves to Thursday at ten." });
  await page.getByRole("button", { name: "What did I miss?" }).click();
  await expect(page.getByRole("listitem").first()).toContainText("The team meeting moves to Thursday at ten.");
  await expect(page.locator(".live .big")).toHaveText("Thursday", { timeout: 20_000 });
  expect((await judged).postData()).not.toContain("Tuesday");
  await expect(page.getByText("We read the signing as")).toContainText("The team meeting will be at 10:00.");
  await clean(page);
  await page.getByRole("button", { name: "I saw it" }).click();
  expect((await calls(page)).map((c) => c[0])).toEqual(["live", "alert", "quiet"]);
  expect((await calls(page))[1]![1]).toBe("Thursday");
});

test("live: a linked watch gets the word, and loses it when it was seen", async ({ page }) => {
  await stub(page, missed);
  const sent: unknown[] = [];
  await page.route("**/api/watch/*", (r) => {
    if (r.request().url().endsWith("/WRONG7")) return r.fulfill({ status: 404, json: { error: "No watch shows this code." } });
    sent.push(r.request().postDataJSON().word);
    return r.fulfill({ json: { listening: true } });
  });
  await page.goto("/check?live");
  await page.getByText("Show alerts on a watch too").click();
  const code = page.getByLabel("The code on your watch");
  await code.fill("wrong7");
  await page.getByRole("button", { name: "Link the watch" }).click();
  await expect(page.getByText("No watch shows this code.")).toBeVisible();
  await code.fill("k7m 3qx");
  await page.getByRole("button", { name: "Link the watch" }).click();
  await expect(page.getByText("Your watch is linked.")).toBeVisible();
  await clean(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Keep your eyes on your interpreter" })).toBeVisible();
  await page.waitForTimeout(3500);
  await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s1", text: "The team meeting will be at 10:00.", status: "final" }] });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The team meeting moves to Thursday at ten." });
  await expect(page.locator(".live .big")).toHaveText("Thursday", { timeout: 20_000 });
  await page.getByRole("button", { name: "I saw it" }).click();
  // Closing the page must not leave a watch that looks as if we were still watching.
  await expect.poll(() => sent.map((w) => (w as { title: string } | null)?.title ?? null).filter((t, i, all) => i === 0 || t !== all[i - 1])).toEqual([null, "Eyes on your interpreter", "Thursday", "Eyes on your interpreter"]);
  await page.evaluate(() => dispatchEvent(new Event("pagehide")));
  await expect.poll(() => sent.at(-1)).toBeNull();
});

test("live: an old watch code does not look linked", async ({ page }) => {
  await stub(page, missed);
  await page.addInitScript(() => localStorage.setItem("as-signed.watch", "ACDEFH"));
  await page.route("**/api/watch/*", (r) => r.fulfill({ status: 404, json: { error: "No watch shows this code." } }));
  await page.goto("/check?live");
  await expect(page.getByText("The old code has ended.")).toBeVisible();
  await expect(page.getByLabel("The code on your watch")).toBeVisible();
});

test("the card to show the room opens without the keyboard", async ({ page }) => {
  await page.goto("/check?sample=meeting");
  await page.getByRole("button", { name: "Ask again" }).first().click();
  await expect(page.getByRole("button", { name: "Say it out loud" })).toBeFocused();
  await expect(page.getByRole("textbox")).toHaveValue(/Thursday/);
});

test("live: on a weak connection it says so and raises nothing", async ({ page }) => {
  await stub(page, missed);
  await page.addInitScript(() => { (window as any).sent = { type: "outbound-rtp", kind: "video", frameHeight: 60, qualityLimitationReason: "bandwidth" }; });
  await page.goto("/check?live");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Weak connection" })).toBeVisible({ timeout: 8000 });
  await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s1", text: "Thank you for watching this video.", status: "final" }] });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The team meeting moves to Thursday at ten." });
  await page.waitForTimeout(12_000);
  await expect(page.locator(".live.alert")).toHaveCount(0);
  expect((await calls(page)).filter((c) => c[0] === "alert").map((c) => c[1])).toEqual(["Weak connection"]);
});

test("live: a connection that fails during the comparison raises nothing", async ({ page }) => {
  await stub(page, missed);
  await page.route("**/api/compare", async (r) => {
    await page.evaluate(() => { (window as any).sent = { type: "outbound-rtp", kind: "video", frameHeight: 60, qualityLimitationReason: "bandwidth" }; });
    await expect(page.getByRole("heading", { name: "Weak connection" })).toBeVisible({ timeout: 8000 });
    await r.fulfill({ json: missed });
  });
  await page.goto("/check?live");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Keep your eyes on your interpreter" })).toBeVisible();
  await page.waitForTimeout(3500);
  const answered = page.waitForResponse("**/api/compare");
  await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s1", text: "The team meeting will be at 10:00.", status: "final" }] });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The team meeting moves to Thursday at ten." });
  await answered;
  await page.waitForTimeout(1000);
  await expect(page.locator(".live.alert")).toHaveCount(0);
});

test("live: signing that nobody voices is reported, also at the very start", async ({ page }) => {
  await stub(page, { ok: true, lines: [] });
  await page.goto("/check");
  await page.getByRole("radio", { name: /said for me/ }).check({ force: true });
  await page.getByRole("button", { name: /Go live/ }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Watching and listening" })).toBeVisible();
  await emit(page, { type: "slr.transcript.done", item_id: "s1", text: "I led the project." });
  await expect(page.getByText("we hear no voice yet")).toBeVisible({ timeout: 20_000 });
});

test("live: says so before the camera opens when today's credit is used up", async ({ page }) => {
  await page.route("**/api/open", (r) => r.fulfill({ json: { open: false } }));
  await page.goto("/check?live");
  await expect(page.getByText("Live reading is closed until midnight UTC")).toBeVisible();
  await page.getByRole("checkbox").check();
  await expect(page.getByRole("button", { name: "Use the camera" })).toBeDisabled();
});

test("a video shared from another app waits for consent", async ({ page }) => {
  await page.route("**/__shared", (r) => r.fulfill({ path: "public/scene/again.mp4", contentType: "video/mp4" }));
  await page.goto("/check?shared");
  const button = page.getByRole("button", { name: "Check the video you shared" });
  await expect(button).toBeDisabled();
  await page.getByRole("checkbox").check();
  await expect(button).toBeEnabled();
});

for (const [size, width, height] of [["phone", 390, 844], ["computer", 1280, 800]] as const)
  for (const path of ["/", "/check", "/check?sample=meeting", "/check?sample=interview", "/check?live"])
    test(`accessible on a ${size}: ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      if (path.includes("sample")) await expect(page.locator(".line.check").first()).toBeVisible();
      await clean(page);
    });
