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
    await expect(page.locator(".line.check").first()).toBeVisible();
    if (include) await expect.poll(() => comparisons.join("")).toContain(privatePoint);
    else expect(comparisons.join("")).not.toContain(privatePoint);
    await page.getByRole("button", { name: "Delete and go back" }).click();
  }
});

// Keep real Chromium camera, microphone and MediaRecorder. Replace the remote connection only.
async function live(page: Page, accept = true) {
  await page.addInitScript((accept) => {
    if (accept) localStorage.setItem("as-signed.terms", "yes");
    const w = window as any;
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (options) => {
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
      async setRemoteDescription() { channel.onmessage({ data: JSON.stringify({ type: "session.admitted" }) }); }
      async getStats() { return new Map(); }
      close() {}
    };
  }, accept);
  const uploads: string[] = [];
  await page.route("**/api/open", (r) => r.fulfill({ json: { open: true } }));
  await page.route(/\/api\/live\?/, (r) => r.fulfill({ json: { call: "c1", iceServers: [] } }));
  await page.route("**/api/live/c1", (r) => r.fulfill({ body: "v=0" }));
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

test("declining terms releases the camera and microphone immediately", async ({ page }) => {
  const uploads = await live(page, false);
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText(/terms were not accepted/)).toBeVisible();
  expect(await tracks(page)).toEqual(["ended", "ended"]);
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
