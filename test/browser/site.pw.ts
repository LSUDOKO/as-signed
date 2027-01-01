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
  await page.getByRole("button", { name: "End session" }).click();
  await page.getByText("Review moments on this device (1)").click();
  await expect(page.getByText(/Live checking paused/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Replay interruption 1" })).toBeVisible();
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
  const button = page.getByRole("button", { name: "Upload selected video" });
  await expect(page.getByText(/shared video is waiting/)).toBeVisible();
  await expect(button).toHaveCount(0);
  await page.getByRole("checkbox").check();
  await expect(page.getByLabel("Review your recording")).toHaveAttribute("src", /^blob:/);
  await expect(button).toBeEnabled();
  await page.getByRole("button", { name: "Remove video" }).click();
  await expect(button).toHaveCount(0);
});

for (const [size, width, height] of [["phone", 390, 844], ["computer", 1280, 800]] as const)
  for (const path of ["/", "/check", "/check?sample=meeting", "/check?sample=interview", "/check?live"])
    test(`accessible on a ${size}: ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      if (path.includes("?live")) await page.route("**/api/open", (r) => r.fulfill({ json: { open: true } }));
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      if (path.includes("sample")) await expect(page.locator(".line.check").first()).toBeVisible();
      await clean(page);
    });

test("live: let the signer edit a correction before showing it and keep the alert until acknowledged", async ({ page }) => {
  const line = { ...missed.lines[0], signedId: "s1", signed: "I have 15 reports.", voiced: "I have 50 reports.", signedKey: "15", voicedKey: "50" };
  await stub(page, { ok: true, lines: [line] });
  await page.goto("/check");
  await page.getByRole("radio", { name: /said for me/ }).check({ force: true });
  await page.getByRole("button", { name: /Go live/ }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Watching and listening" })).toBeVisible();
  await emit(page, { type: "slr.transcript.done", item_id: "s1", text: line.signed });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: line.voiced });
  await page.getByRole("button", { name: "Show my correction" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(line.signed);
  await page.getByRole("textbox").fill("I have fifteen reports.");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator(".live.alert")).toBeVisible();
  await page.getByRole("button", { name: "I saw it" }).click();
  await expect(page.locator(".live.alert")).toHaveCount(0);
  const uploads: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/api/read")) uploads.push(r.url()); });
  await page.getByRole("button", { name: "End session" }).click();
  await page.getByText("Review live alerts on this device (1)").click();
  await page.getByRole("button", { name: "Replay alert 1" }).click();
  await expect(page.getByRole("dialog")).toContainText("I have 15 reports.");
  await expect(page.getByRole("dialog").locator("video")).toHaveAttribute("src", /^blob:/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Discard recording" }).click();
  await expect(page.getByText("Review live alerts on this device")).toHaveCount(0);
  expect(uploads).toEqual([]);
});

test("replay keeps the signing visible at a slower speed without another upload", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const api: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/api/")) api.push(r.url()); });
  await page.goto("/check?sample=meeting");
  await page.getByRole("button", { name: "Replay this moment" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Thursday");
  await expect(dialog.locator("video")).toHaveJSProperty("paused", false);
  await dialog.getByRole("button", { name: "Slow motion off" }).click();
  await expect(dialog.locator("video")).toHaveJSProperty("playbackRate", 0.65);
  await clean(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replay this moment" })).toBeFocused();
  expect(api).toEqual([]);
});

test("the editable card doesn't resolve an alert and the signer can undo or export only open questions", async ({ page }) => {
  await page.goto("/check?sample=interview");
  await page.getByRole("button", { name: /Correct it/ }).first().click();
  await page.keyboard.press("Escape");
  await expect(page.getByText("0 of 2 reviewed")).toBeVisible();
  await page.getByRole("button", { name: "We cleared it up" }).first().click();
  await expect(page.getByText("1 of 2 reviewed")).toBeVisible();
  await clean(page);
  const download = async (name: string) => {
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name }).click();
    const { readFile } = await import("node:fs/promises");
    return readFile(await (await file).path(), "utf8");
  };
  const note = await download("Save open questions only");
  expect(note).toContain("in writing");
  expect(note).not.toMatch(/I led|Dana|twelve/);
  const record = await download("Save this record");
  expect(record).toContain("I checked this with the room.");
  expect(record).toContain("Still to check");
  await page.getByRole("button", { name: "The voicing is fine" }).click();
  await expect(page.getByRole("heading", { name: "Review complete" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save open questions only" })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo decision" }).first().click();
  await expect(page.getByRole("heading", { name: "1 line to check" })).toBeVisible();
});

test("a missing sound track is not evidence of a missing fact", async ({ page }) => {
  await page.route("**/samples/meeting.json", (r) => r.fulfill({ json: { ...meeting, voiced: { ...meeting.voiced, segments: [] } } }));
  await page.goto("/check?sample=meeting");
  await expect(page.getByRole("heading", { name: "We could not hear the speech" })).toBeVisible();
  await page.getByText("Ask without recording again").click();
  await page.getByRole("button", { name: "Repeat in ASL" }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Please repeat the last point in ASL.");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Thank you for coming.", { exact: false }).last()).toBeVisible();
  await expect(page.locator(".line.check")).toHaveCount(0);
});

test("a direct link to Change a word opens the exercise and changing text clears the verdict", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/compare", (r) => r.fulfill({ json: missed }));
  await page.goto("/#try");
  await expect(page.getByLabel("Spoken line 1")).toBeInViewport();
  const check = page.getByRole("button", { name: "Check it" });
  await check.click();
  await expect(page.locator("#try .line.check")).toBeVisible();
  for (let i = 1; i <= 4; i++) await page.getByLabel("Spoken line " + i).fill("");
  await expect(page.locator("#try .line.check")).toHaveCount(0);
  await expect(check).toBeDisabled();
});

test("a bookmark works without an alert and stays local to the open sample", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const calls: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/api/")) calls.push(r.url()); });
  await page.goto("/check?sample=interview");
  await page.locator(".stage > video").evaluate((v: HTMLVideoElement) => { v.currentTime = 20; });
  const mark = page.getByRole("button", { name: "Mark this moment" });
  await mark.click();
  await mark.click();
  await expect(page.getByText("Your bookmarks (1)")).toBeVisible();
  await page.getByRole("button", { name: "Replay bookmark 1" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Your bookmark at 0:20");
  await expect(dialog.locator("video")).toHaveJSProperty("paused", false);
  const time = await dialog.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime);
  expect(time).toBeGreaterThanOrEqual(8);
  expect(time).toBeLessThan(15);
  await clean(page);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(mark).toBeVisible();
  await expect(page.getByText(/Your bookmarks/)).toHaveCount(0);
  expect(calls).toEqual([]);
});

test("holding alerts preserves the question without disclosing words to phone or watch", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const line = { ...missed.lines[0], signedId: "s1", signed: "Bring 15 reports.", voiced: "Bring 50 reports.", signedKey: "15", voicedKey: "50" };
  await stub(page, { ok: true, lines: [line] });
  const watch: string[] = [];
  await page.addInitScript(() => localStorage.setItem("as-signed.watch", "ACDEFH"));
  await page.route("**/api/watch/*", (r) => {
    watch.push(r.request().postData() ?? "");
    return r.fulfill({ json: { listening: true } });
  });
  await page.goto("/check");
  await page.getByRole("radio", { name: /said for me/ }).check({ force: true });
  await page.getByRole("button", { name: /Go live/ }).click();
  await page.getByLabel("When a detail may have changed").selectOption("later");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByRole("heading", { name: "Watching and listening" })).toBeVisible();
  await page.getByRole("button", { name: "Mark this moment" }).click();
  await emit(page, { type: "slr.transcript.done", item_id: "s1", text: line.signed });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: line.voiced });
  await expect(page.getByText(/Alerts held for later · 1 waiting/)).toBeVisible({ timeout: 8000 });
  expect(watch.join("")).toContain("Alerts held");
  expect(watch.join("")).not.toContain("reports");
  expect((await calls(page)).some((c) => c[0] === "alert")).toBe(false);
  await expect(page.locator(".live.alert")).toHaveCount(0);
  await clean(page);
  await page.getByRole("button", { name: "Show alerts now" }).click();
  await expect(page.locator(".live.alert")).toContainText("Bring 15 reports");
  await page.getByRole("button", { name: "Keep alerts for later" }).click();
  await page.getByRole("button", { name: "End session" }).click();
  // A bookmark is not a flag. Count the held detail only once after revealing it.
  await expect(page.getByText(/Time live on this device: 0:[0-5]\d\. Details flagged for review: 1\./)).toBeVisible();
  await page.getByText("Review moments on this device (2)").click();
  await expect(page.getByText(/Your bookmark at/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Replay alert 2" })).toBeVisible();
  // The signer judges the flag. Only counts are saved, and nothing is sent.
  const sent: string[] = [];
  page.on("request", (req) => { if (req.url().includes("/api/")) sent.push(req.url()); });
  await page.getByText("Were we right? Check this session").click();
  await expect(page.getByText("Not checked 1. Missed: not checked.")).toBeVisible();
  await expect(page.getByLabel(/Could you ask before/)).toHaveCount(0);
  await page.getByRole("radio", { name: /^Right:/ }).check();
  const timing = page.getByLabel(/Could you ask before/);
  await expect(timing).toHaveValue("");
  await page.getByRole("button", { name: "Save counts only" }).click();
  expect((await calls(page)).at(-1)![1]).toContain("Timing not checked: 1");
  await timing.selectOption("true");
  for (const invalid of ["-1", "1.5", "100"]) {
    await page.getByLabel(/Details we missed/).fill(invalid);
    await expect(page.getByText(/Enter a whole number/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save counts only" })).toBeDisabled();
  }
  await page.getByLabel(/Details we missed/).fill("2");
  await page.getByLabel("Who signed?").selectOption("an avatar");
  await expect(page.getByText("Right 1. Wrong 0. Not sure 0. Not checked 0. Missed: 2.")).toBeVisible();
  await clean(page);
  await page.getByRole("button", { name: "Save counts only" }).click();
  const saved = (await calls(page)).at(-1)!;
  expect(saved[0]).toBe("share");
  expect(saved[1]).toContain("Who signed: an avatar");
  expect(saved[1]).toContain("Could ask in time: 1 of 1 checked for timing");
  expect(saved[1]).not.toContain("reports");
  expect(sent).toEqual([]);
});

test("a reply requires the signer’s decision and saves separately from the readings", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 750 });
  const network: string[] = [];
  page.on("request", r => { if (r.url().includes("/api/")) network.push(r.url()); });
  await page.goto("/check?sample=meeting");
  await page.getByRole("button", { name: "Ask again" }).first().click();
  await page.getByText("Type a reply here").click();
  const show = page.getByText("Show reply to signer");
  await expect(show).toBeDisabled();
  await page.getByLabel(/Type the detail/).fill("Friday");
  await show.click();
  await page.getByText("Ask for a change").click();
  await page.getByLabel(/Type the detail/).fill("Thursday in room C");
  await show.click();
  await clean(page);
  await page.getByText("I confirm this reply").click();
  await expect(page.getByText("Review complete")).toBeVisible();
  const download = async (name: string) => {
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name }).click();
    return (await import("node:fs/promises")).readFile(await (await file).path(), "utf8");
  };
  expect(await download("Save confirmed replies only")).toBe("Typed replies I confirmed\n\nThursday in room C");
  expect(await download("Save this record")).not.toContain("room C");
  await page.getByText("Undo decision").click();
  await expect(page.getByText("Save confirmed replies only")).toHaveCount(0);
  await expect(page.getByText("1 line to check")).toBeVisible();
  expect(network).toEqual([]);
});

test("dismissed reply never clears the line or enters an export", async ({ page }) => {
  await page.goto("/check?sample=interview");
  await page.getByRole("button", { name: /Correct it/ }).first().click();
  await page.getByText("Type a reply here").click();
  await page.getByLabel(/Type the detail/).fill("Do not save this draft");
  await page.getByText("Show reply to signer").click();
  await page.getByText("Discard reply").click();
  await expect(page.getByText("0 of 2 reviewed")).toBeVisible();
  await expect(page.getByText("Save confirmed replies only")).toHaveCount(0);
  await expect(page.getByText("Do not save this draft")).toHaveCount(0);
});

test("a live question survives a fresh reading with no alert, without sending the question", async ({ page }) => {
  await stub(page, missed);
  await page.goto("/check?live");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByText("Keep your eyes on your interpreter")).toBeVisible();
  await page.waitForTimeout(3500);
  await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s1", text: "The team meeting will be at 10:00.", status: "final" }] });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The team meeting moves to Thursday at ten." });
  await page.getByRole("button", { name: /I’m not sure/ }).click({ timeout: 20000 });
  await expect(page.getByText("1 saved for review")).toBeVisible();
  await page.getByText("End session").click();
  await page.getByText("We cleared it up").click();
  await page.getByText("Reopen question").click();
  await page.getByText("Show my question").click();
  await expect(page.getByRole("textbox")).toHaveValue(/Thursday/);
  await page.keyboard.press("Escape");
  const side = { segments: [{ id: "s2", text: "Another reading.", start: 0, end: 1 }], status: "completed" };
  await page.route("**/api/read?*", (r) => r.fulfill({ json: r.request().method() === "POST" ? { file: "one" } : { done: true, signed: side, voiced: side } }));
  await page.route("**/api/compare", r => {
    expect(r.request().postData()).not.toContain("Thursday");
    return r.fulfill({ json: { ok: true, lines: [{ ...missed.lines[0], signed: "Another reading.", voiced: "Another reading.", kind: "same" }] } });
  });
  await page.getByText("Upload for review").click();
  await expect(page.getByText("No line stands out")).toBeVisible();
  await expect(page.getByText(/1 open question from live mode/)).toBeVisible();
  await page.getByText("Save open questions only").click();
  expect(JSON.stringify(await calls(page))).toContain("check this part");
  await page.getByText("We cleared it up").click();
  await expect(page.getByText("Save open questions only")).toHaveCount(0);
});

test("the avatar can be slowed and replayed without requesting another interpretation", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("as-signed.terms", "yes"));
  let jobs = 0;
  await page.route("**/api/sign*", r => r.fulfill({ json: r.request().method() === "POST" ? { id: String(++jobs) } : { status: "completed", url: "/samples/meeting.mp4" } }));
  await page.goto("/check?sample=meeting");
  await page.getByText("See it in ASL").click();
  await page.getByText("Slow signing off").click();
  await page.getByText("Replay signing").click();
  await expect(page.locator(".avatar video")).toHaveJSProperty("playbackRate", .65);
  expect(jobs).toBe(1);
});

test("the signer can challenge a quiet line, replay it and ask about only that line", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", r => { if (r.url().includes("/api/")) requests.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/check?sample=meeting");
  await page.getByText("I saw it", { exact: true }).click();
  await page.getByRole("button", { name: "Check this line too" }).first().click();
  await expect(page.getByText("Your question · No automatic alert")).toBeFocused();
  await clean(page);
  const manual = page.locator(".line.check");
  await manual.getByText("Replay this moment").click();
  await expect(page.locator("dialog.replay")).toBeVisible();
  await page.keyboard.press("Escape");
  const download = page.waitForEvent("download");
  await page.getByText("Save open questions only").click();
  const text = await (await import("node:fs/promises")).readFile(await (await download).path(), "utf8");
  expect(text).toContain("Thanks for coming");
  expect(text).not.toContain("Thursday");
  await page.getByText("Remove my question").click();
  await expect(page.getByText("Review complete")).toBeVisible();
  expect(requests).toEqual([]);
});

test("a silent comparison still allows correction and confirmation", async ({ page }) => {
  const lines = meeting.compared.lines.map(l => ({ ...l, kind: "same" }));
  await page.route("**/samples/meeting.json", r => r.fulfill({ json: { ...meeting, compared: { ok: true, lines } } }));
  await page.goto("/check?sample=meeting");
  await expect(page.getByText("No line stands out")).toBeVisible();
  await page.getByRole("button", { name: "Check this line too" }).first().click();
  await page.getByText("Fix our reading").click();
  await page.getByText("You misread the signing").click();
  await expect(page.getByLabel("What was signed?")).toBeVisible();
  await page.getByText("Cancel", { exact: true }).click();
  await page.getByText("We cleared it up").click();
  await expect(page.getByText("Review complete")).toBeVisible();
  await page.getByText("Undo decision").click();
  await expect(page.getByText("1 line to check")).toBeVisible();
});

test("private cards work offline on a phone and clear both sides", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(() => {
    (window as any).captures = 0;
    navigator.mediaDevices.getUserMedia = async () => { (window as any).captures++; throw Error("no camera"); };
  });
  const requests: string[] = [];
  page.on("request", r => { if (r.url().includes("/api/") || r.method() !== "GET") requests.push(r.url()); });
  await page.goto("/check?cards");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.getByText("Write the details").waitFor();
  await context.setOffline(true);
  await clean(page);
  await click("Write the details");
  await expect(page.getByText("Say it out loud")).toHaveCount(0);
  await page.getByRole("textbox").fill("Private date?");
  await click("Type a reply here");
  await page.getByRole("textbox").fill("Monday");
  await click("Show reply to signer");
  await clean(page);
  await click("Ask for a change");
  await page.getByRole("textbox").fill("Private Thursday");
  await click("Show reply to signer");
  await click("I confirm this reply");
  await expect(page.locator("dialog:has(.card)")).toHaveCount(0);
  await expect(page.getByText("Private date?")).toBeVisible();
  await expect(page.getByText("Private Thursday")).toBeVisible();
  await click("Clear both and start over");
  await expect(page.getByText(/Private date|Private Thursday/)).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, location.href]))).not.toContain("Private");
  expect(await page.evaluate(() => (window as any).captures)).toBe(0);
  expect(requests).toEqual([]);
});

test("declining live capture still allows a custom request and discarded reply", async ({ page }) => {
  await stub(page, missed);
  await page.goto("/check?live");
  await page.getByText("Ask without recording").click();
  await page.getByText("Write my own").click();
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(page.getByText("Type a reply here")).toBeDisabled();
  await page.getByRole("textbox").fill("Can we pause?");
  await page.getByText("Type a reply here").click();
  await page.getByRole("textbox").fill("Not yet");
  await page.getByText("Show reply to signer").click();
  await page.getByText("Discard reply").click();
  await page.getByText("Request an interpreter").click();
  await expect(page.getByRole("textbox")).toHaveValue(/qualified ASL interpreter/);
  await page.getByText("Type a reply here").click();
  await expect(page.getByRole("textbox")).toHaveValue("");
});

for (const late of [false, true]) {
  test(`live weekday check ${late ? "withdraws on a late sign" : "alerts before the usual nine seconds"}`, async ({ page }) => {
    await stub(page, missed);
    let comparisons = 0;
    const sign = (text: string) => emit(page, { type: "slr.transcript.delta", segments: [
      { id: "s1", text: "The team meeting will be at 10:00.", status: "final" },
      { id: "s2", text: "Send an email.", status: "final" },
      { id: "s3", text, status: "tentative" },
    ] });
    await page.route("**/api/compare", async r => {
      comparisons++;
      if (late && comparisons === 1) await sign("Thursday");
      await r.fulfill({ json: comparisons === 1 ? missed : { ok: true, lines: [] } });
    });
    await page.goto("/check?live");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Use the camera" }).click();
    await expect(page.getByRole("heading", { name: "Keep your eyes on your interpreter" })).toBeVisible();
    await page.waitForTimeout(3200);
    const start = Date.now();
    await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The meeting moves to Thursday at ten." });
    await emit(page, { type: "asr.transcript.done", item_id: "v2", text: "Send an email." });
    await page.waitForTimeout(100);
    await sign("Bring copies.");
    if (!late) {
      await expect(page.locator(".live .big")).toHaveText("Thursday", { timeout: 8300 });
      console.log("Simulated weekday alert after final speech (ms)", Date.now() - start);
    }
    await expect.poll(() => comparisons, { timeout: 8500 }).toBeGreaterThan(0);
    await page.waitForTimeout(Math.max(0, start + 9800 - Date.now()));
    expect((await calls(page)).filter(c => c[0] === "alert")).toHaveLength(late ? 0 : 1);
    expect(comparisons).toBeGreaterThanOrEqual(2);
  });
}

for (const [pace, seconds] of [["standard", 9], ["extra", 12]] as const) {
  test(`a signer can wait ${seconds}s even when the weekday qualifies for an early check`, async ({ page }) => {
    await stub(page, missed);
    await page.addInitScript(() => {
      window.fetch = new Proxy(window.fetch, {
        apply(target, receiver, args) {
          if (args[0] === "/api/compare") args[1]?.signal?.addEventListener("abort", () => { (window as any).cancelled = true; });
          return Reflect.apply(target, receiver, args);
        },
      });
    });
    let release!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/compare", async r => {
      await held;
      await r.fulfill({ json: missed }).catch(() => {});
    });
    await page.goto("/check?live");
    await page.getByLabel("Time for the interpreter to catch up").selectOption(pace);
    await expect(page.getByText(/Early checks are off/)).toBeVisible();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Use the camera" }).click();
    await expect(page.getByRole("heading", { name: "Keep your eyes on your interpreter" })).toBeVisible();
    await page.waitForTimeout(3200);
    const request = page.waitForRequest("**/api/compare");
    const start = Date.now();
    await emit(page, { type: "asr.transcript.done", item_id: "v1", text: "The meeting moves to Thursday at ten." });
    await emit(page, { type: "asr.transcript.done", item_id: "v2", text: "Send an email." });
    await page.waitForTimeout(100);
    await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s1", text: "The meeting is at ten. Send an email.", status: "final" }] });
    try {
      await request;
      const elapsed = Date.now() - start;
      expect(elapsed).toBeGreaterThanOrEqual(seconds * 1000 - 5);
      expect(elapsed).toBeLessThan(seconds * 1000 + 2000);
      await page.getByRole("button", { name: "End session" }).click();
      await expect.poll(() => page.evaluate(() => (window as any).cancelled)).toBe(true);
    } finally {
      release();
    }
    expect((await calls(page)).filter(c => c[0] === "alert")).toHaveLength(0);
  });
}

test("a held alert can be answered locally and a new upload excludes the private reply", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const line = { ...missed.lines[0], signedId: "s1", signed: "Bring 15 reports.", voiced: "Bring 50 reports.", signedKey: "15", voicedKey: "50" };
  await stub(page, { ok: true, lines: [line] });
  const requests: string[] = [];
  page.on("request", req => { if (req.url().includes("/api/")) requests.push(req.url() + (req.postDataBuffer()?.includes("Private response") ? " leak" : "")); });
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.goto("/check");
  await page.getByRole("radio", { name: /said for me/ }).check({ force: true });
  await page.getByRole("button", { name: /Go live/ }).click();
  await page.getByLabel("When a detail may have changed").selectOption("later");
  await page.getByRole("checkbox").check();
  await click("Use the camera");
  await expect(page.getByRole("heading", { name: "Watching and listening" })).toBeVisible();
  await emit(page, { type: "slr.transcript.done", item_id: "s1", text: line.signed });
  await emit(page, { type: "asr.transcript.done", item_id: "v1", text: line.voiced });
  await expect(page.getByText(/Alerts held for later · 1 waiting/)).toBeVisible({ timeout: 8000 });
  await click("End session");
  await page.getByText(/Review live alerts on this device/).click();
  await click("Keep as a question");
  await click("Save open questions only");
  expect((await calls(page)).at(-1)?.[1]).toContain("Bring 15 reports");
  await click("Show my question");
  await click("Type a reply here");
  await page.getByRole("textbox").fill("Private response 15");
  await click("Show reply to signer");
  await click("I confirm this reply");
  await expect(page.getByText("Save open questions only")).toHaveCount(0);
  await click("Save confirmed replies only");
  expect((await calls(page)).at(-1)).toEqual(["share", "Typed replies I confirmed\n\nPrivate response 15"]);
  expect(requests.some(r => r.includes("/api/read"))).toBe(false);
  await clean(page);
  const side = { segments: [{ id: "s2", text: "Another reading.", start: 0, end: 1 }], status: "completed" };
  await page.route("**/api/read?*", r => r.fulfill({ json: r.request().method() === "POST" ? { file: "one" } : { done: true, signed: side, voiced: side } }));
  await page.route("**/api/compare", r => r.fulfill({ json: { ok: true, lines: [{ ...line, kind: "same" }] } }));
  await click("Upload for review");
  await expect(page.getByText("No line stands out")).toBeVisible();
  await expect(page.locator(".recap").getByText("Private response 15")).toBeVisible();
  await click("Save this record");
  expect((await calls(page)).at(-1)?.[1]).not.toContain("Private response");
  await click("Save confirmed replies only");
  expect((await calls(page)).at(-1)).toEqual(["share", "Typed replies I confirmed\n\nPrivate response 15"]);
  await click("Clear reply and reopen question");
  await expect(page.getByText("Save confirmed replies only")).toHaveCount(0);
  await expect(page.getByText("Save open questions only")).toBeVisible();
  expect(requests.some(r => r.includes(" leak") || r.includes("Private"))).toBe(false);
});

test("private watch alerts stay distinct without sending either reading to the watch or phone", async ({ page }) => {
  const lines = ["Thursday", "Friday"].map((day, i) => ({
    ...missed.lines[0], id: "l" + i, signedId: "s" + i, voicedIds: ["v" + i],
    signed: "Private appointment", voiced: "Confidential visit on " + day, voicedKey: day,
  }));
  await stub(page, { ok: true, lines });
  const sent: any[] = [];
  await page.addInitScript(() => localStorage.setItem("as-signed.watch", "ACDEFH"));
  await page.route("**/api/watch/*", r => {
    sent.push(r.request().postDataJSON().word);
    return r.fulfill({ json: { listening: true } });
  });
  await page.goto("/check?live");
  await page.getByLabel("Watch and Android notifications").selectOption("private");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  await expect(page.getByText("Keep your eyes on your interpreter")).toBeVisible();
  await page.waitForTimeout(3300);
  await emit(page, { type: "slr.transcript.delta", segments: [{ id: "s0", text: "Private appointment", status: "final" }] });
  for (const l of lines) await emit(page, { type: "asr.transcript.done", item_id: l.voicedIds[0], text: l.voiced + "." });
  for (const [i, l] of lines.entries()) {
    await expect(page.locator(".live .big")).toHaveText(l.voicedKey, { timeout: 20000 });
    await expect.poll(() => sent.at(-1)).toEqual({ about: "As Signed", title: "Check a detail", text: `Alert ${i + 1}. Open the live page.` });
    await page.getByRole("button", { name: /I saw it/ }).click();
  }
  await expect.poll(() => sent.at(-1)?.quiet).toBe(true);
  const notifications = (await calls(page)).filter(c => c[0] === "alert");
  expect(notifications).toHaveLength(2);
  expect(JSON.stringify([sent, notifications])).not.toMatch(/Thursday|Friday|confidential|appointment|visit/i);
});
