import { expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class {} }));
const { part } = await import("../worker/index");
const ask = async (range?: string) => {
  const r = await part(new Request("https://x/scene/main.mp4", { headers: range ? { range } : {} }), new Response("0123456789"));
  return [r.status, r.headers.get("content-range"), await r.text()];
};

it("answers with the part of a video that Safari asks for", async () => {
  expect(await ask()).toEqual([200, null, "0123456789"]);
  expect(await ask("bytes=0-1")).toEqual([206, "bytes 0-1/10", "01"]);
  expect(await ask("bytes=8-")).toEqual([206, "bytes 8-9/10", "89"]);
  expect(await ask("bytes=-3")).toEqual([206, "bytes 7-9/10", "789"]);
  expect(await ask("bytes=10-")).toEqual([416, "bytes */10", ""]);
});
