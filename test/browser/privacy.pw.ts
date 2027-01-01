import { expect, type Page, test } from "@playwright/test";
import interview from "../../public/samples/interview.json" with { type: "json" };

const privatePoint = "My private point";
const consent = (page: Page) => page.getByRole("checkbox", { name: /Everyone here agreed/ });
const keyPoints = (page: Page) => page.getByRole("checkbox", { name: /Include my saved key points/ });

async function withPoints(page: Page) {
  await page.addInitScript((point) => {
    localStorage.setItem("as-signed.points", JSON.stringify([point]));
    localStorage.setItem("as-signed.terms", "yes");
  }, privatePoint);
  const comparisons: string[] = [];
  await page.route("**/api/compare", (r) => {
    comparisons.push(r.request().postData() ?? "");
    return r.fulfill({ json: interview.compared });
  });
  return comparisons;
}

test("a saved sample never displays or sends my private key points", async ({ page }) => {
  const comparisons = await withPoints(page);
  await page.goto("/check?sample=interview");
  await expect(page.locator(".line.check").first()).toBeVisible();
  await expect(page.getByText(privatePoint)).toHaveCount(0);
  expect(comparisons).toHaveLength(0);
});

test("my key points are optional and both permissions reset for the next conversation", async ({ page }) => {
  const comparisons = await withPoints(page);
  await page.route("**/api/read?*", (r) => r.fulfill({
    json: r.request().method() === "POST" ? { file: "one" } : { done: true, signed: interview.signed, voiced: interview.voiced },
  }));
  await page.goto("/check");
  await page.getByRole("radio", { name: /said for me/ }).check({ force: true });
  for (const include of [true, false]) {
    await page.getByRole("button", { name: /Record or upload/ }).click();
    await expect(consent(page)).not.toBeChecked();
    await expect(keyPoints(page)).not.toBeChecked();
    await consent(page).check();
    if (include) await keyPoints(page).check();
    comparisons.length = 0;
    await page.getByLabel("Choose a video").setInputFiles("public/samples/interview.mp4");
    await page.getByRole("button", { name: "Upload selected video" }).click();
    await expect(page.locator(".line.check").first()).toBeVisible();
    if (include) await expect.poll(() => comparisons.join("")).toContain(privatePoint);
    else expect(comparisons.join("")).not.toContain(privatePoint);
    await page.getByRole("button", { name: "Delete and go back" }).click();
  }
});

// Keep real Chromium camera, microphone and MediaRecorder. Replace the remote connection only.
async function live(page: Page, accept = true, mode: "normal" | "stalled" | "queued" = "normal") {
  await page.addInitScript(({ accept, mode }) => {
    if (accept) localStorage.setItem("as-signed.terms", "yes");
    const w = window as any;
    w.captureRequests = 0;
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (options) => {
      w.captureRequests++;
      const stream = await get(options);
      w.tracks = stream.getTracks();
      return stream;
    };
    const channel: any = { send() {} };
    w.RTCPeerConnection = class {
      iceGatheringState = "complete";
      localDescription = { sdp: "v=0" };
      addTrack() { return { getParameters: () => ({}), setParameters: async () => {} }; }
      createDataChannel() { return channel; }
      async createOffer() { return {}; }
      async setLocalDescription() {}
      async setRemoteDescription() { channel.onmessage({ data: JSON.stringify({ type: mode === "queued" ? "session.waiting" : "session.admitted" }) }); }
      async getStats() { return new Map(); }
      close() {}
    };
  }, { accept, mode });
  const uploads: string[] = [];
  await page.route("**/api/open", (r) => r.fulfill({ json: { open: true } }));
  await page.route(/\/api\/live\?/, (r) => r.fulfill({ json: { call: "c1", iceServers: [] } }));
  await page.route("**/api/live/c1", (r) => {
    if (mode === "stalled" && r.request().method() === "POST") return;
    return r.fulfill({ body: "v=0" });
  });
  await page.route("**/api/read?*", (r) => {
    uploads.push(r.request().method());
    return r.fulfill({ status: 503, json: { error: "Test upload received" } });
  });
  await page.goto("/check?live");
  await consent(page).check();
  await page.getByRole("button", { name: "Use the camera" }).click();
  return uploads;
}
const tracks = (page: Page) => page.evaluate(() => (window as any).tracks.map((t: MediaStreamTrack) => t.readyState));

test("declining live terms never requests camera or microphone access", async ({ page }) => {
  const uploads = await live(page, false);
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText(/terms were not accepted/)).toBeVisible();
  expect(await page.evaluate(() => (window as any).captureRequests)).toBe(0);
  expect(uploads).toEqual([]);
});

for (const upload of [true, false]) {
  test(`a live recording waits for my choice to ${upload ? "upload" : "discard"}`, async ({ page }) => {
    const uploads = await live(page);
    await expect(page.getByRole("button", { name: "End session" })).toBeVisible();
    await page.waitForTimeout(1200); // One complete MediaRecorder chunk.
    await page.getByRole("button", { name: "End session" }).click();
    const review = page.getByRole("button", { name: "Upload for review" });
    await expect(review).toBeVisible();
    expect(await tracks(page)).toEqual(["ended", "ended"]);
    expect(uploads).toEqual([]);
    if (upload) {
      await review.click();
      await expect(page.getByText("Test upload received")).toBeVisible();
      expect(uploads).toEqual(["POST"]);
      await expect(review).toBeEnabled();
      await page.getByRole("button", { name: "Discard recording" }).click();
    } else {
      await page.getByRole("button", { name: "Discard recording" }).click();
      await page.getByRole("button", { name: /Go live/ }).click();
      await expect(consent(page)).not.toBeChecked();
      expect(uploads).toEqual([]);
    }
  });
}

test("withdrawing consent while camera permission is pending releases the late stream", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any;
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (options) => {
      const stream = await get(options);
      w.tracks = stream.getTracks();
      await new Promise<void>((resolve) => { w.grant = resolve; });
      return stream;
    };
  });
  await page.goto("/check");
  await page.getByRole("button", { name: /Record or upload/ }).click();
  await consent(page).check();
  await page.getByRole("button", { name: "Open the camera" }).click();
  await page.waitForFunction(() => !!(window as any).grant);
  await consent(page).uncheck();
  await page.evaluate(() => (window as any).grant());
  await expect.poll(() => tracks(page)).toEqual(["ended", "ended"]);
});

test("a chosen second reading keeps the local bookmark without sending its timestamp", async ({ page }) => {
  await live(page);
  await page.route("**/api/read?*", (r) => r.fulfill({
    json: r.request().method() === "POST" ? { file: "local" } : { done: true, signed: interview.signed, voiced: interview.voiced },
  }));
  await page.route("**/api/compare", (r) => r.fulfill({ json: interview.compared }));
  await page.getByRole("button", { name: "Mark this moment" }).click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "End session" }).click();
  const sent = page.waitForRequest("**/api/read?*");
  await page.getByRole("button", { name: "Upload for review" }).click();
  const request = await sent;
  expect(request.headers()["content-type"]).toContain("video/");
  expect([...new URL(request.url()).searchParams.keys()]).toEqual(["want", "hint"]);
  await expect(page.getByRole("button", { name: "Replay bookmark 1" })).toBeVisible();
});

test("a stalled live offer releases both tracks and closes the call without uploading", async ({ page }) => {
  await page.clock.install();
  const offer = page.waitForRequest(r => r.url().endsWith("/api/live/c1") && r.method() === "POST");
  const uploads = await live(page, true, "stalled");
  await offer;
  const closed = page.waitForRequest(r => r.url().endsWith("/api/live/c1") && r.method() === "DELETE", { timeout: 4000 });
  await page.clock.fastForward(31_000);
  await closed;
  await expect(page.getByText(/Could not connect in 30 seconds/)).toBeVisible();
  expect(await tracks(page)).toEqual(["ended", "ended"]);
  expect(uploads).toEqual([]);
});

test("first-time acceptance opens capture once and a confirmed queue survives setup timeout", async ({ page }) => {
  await page.clock.install();
  await live(page, false, "queued");
  expect(await page.evaluate(() => (window as any).captureRequests)).toBe(0);
  await page.getByRole("button", { name: "I agree to both" }).click();
  const queue = page.getByText("Waiting for a free place");
  await expect(queue).toBeVisible();
  await page.clock.fastForward(31_000);
  await expect(queue).toBeVisible();
  expect(await page.evaluate(() => (window as any).captureRequests)).toBe(1);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect.poll(() => tracks(page)).toEqual(["ended", "ended"]);
});

for (const voice of [false, true]) {
  test(`local review before upload: ${voice ? "practice voice at time limit" : "camera on manual stop"}`, async ({ page }) => {
    const uploads: string[] = [];
    await page.addInitScript(() => localStorage.setItem("as-signed.terms", "yes"));
    await page.route("**/api/read?*", route => {
      uploads.push(route.request().method());
      return route.fulfill({ status: 503, json: { error: "Simulated upload" } });
    });
    await page.setViewportSize({ width: 375, height: 750 });
    if (voice) await page.clock.install();
    await page.goto(voice ? "/check?interpret" : "/check");
    if (!voice) {
      await page.getByRole("button", { name: /Record or upload/ }).click();
      await consent(page).check();
      await page.getByRole("button", { name: "Open the camera" }).click();
    }
    await page.getByRole("button", { name: voice ? "Record my voice" : "Start recording" }).click();
    const stop = page.getByRole("button", { name: /Stop and/ });
    await expect(stop).toBeVisible();
    await page.waitForTimeout(1200);
    if (voice) await page.clock.fastForward(61_000);
    else await stop.click();
    const player = page.getByLabel("Review your recording");
    await expect(player).toBeVisible({ timeout: 3000 });
    await expect(player).toHaveAttribute("src", /^blob:/);
    await expect.poll(() => player.evaluate((el: HTMLMediaElement) => el.readyState)).toBeGreaterThan(0);
    expect(uploads).toEqual([]);
    if (voice) {
      await page.getByRole("button", { name: "Upload for review" }).click();
      await expect(page.getByText("Simulated upload")).toBeVisible();
      expect(uploads).toEqual(["POST"]);
    } else {
      const url = await player.getAttribute("src");
      await page.getByRole("button", { name: "Discard recording" }).click();
      await expect(page.getByRole("button", { name: "Open the camera" })).toBeVisible();
      await expect(player).toHaveCount(0);
      expect(await page.evaluate(src => fetch(src!).then(() => true, () => false), url)).toBe(false);
      expect(uploads).toEqual([]);
    }
  });
}

test("choosing a video stays local and withdrawing consent clears its preview", async ({ page }) => {
  const uploads: string[] = [];
  await page.addInitScript(() => localStorage.setItem("as-signed.terms", "yes"));
  await page.route("**/api/read?*", r => {
    uploads.push(r.request().method());
    return r.fulfill({ status: 503, json: { error: "Simulated upload" } });
  });
  await page.setViewportSize({ width: 375, height: 750 });
  await page.goto("/check");
  await page.getByRole("button", { name: /Record or upload/ }).click();
  await consent(page).check();
  const choose = () => page.getByLabel("Choose a video").setInputFiles("public/samples/interview.mp4");
  const preview = page.getByLabel("Review your recording");
  await page.getByLabel("Choose a video").setInputFiles({ name: "empty.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(0) });
  await expect(page.getByText(/That file is empty/)).toBeVisible();
  await page.getByRole("button", { name: "Remove video" }).click();
  await choose();
  await expect(preview).toBeVisible({ timeout: 2500 });
  await expect.poll(() => preview.evaluate((el: HTMLVideoElement) => el.readyState)).toBeGreaterThan(0);
  const url = await preview.getAttribute("src");
  await consent(page).uncheck();
  await expect(preview).toHaveCount(0);
  expect(await page.evaluate(src => fetch(src!).then(() => true, () => false), url)).toBe(false);
  await consent(page).check();
  await expect(page.getByRole("button", { name: "Upload selected video" })).toHaveCount(0);
  await choose();
  await page.getByRole("button", { name: "Remove video" }).click();
  expect(uploads).toEqual([]);
  await choose();
  await page.getByRole("button", { name: "Upload selected video" }).click();
  await expect(page.getByText("Simulated upload")).toBeVisible();
  expect(uploads).toEqual(["POST"]);
});
