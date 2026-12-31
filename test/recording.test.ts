import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class {
  constructor(readonly ctx: unknown, readonly env: unknown) {}
} }));
const { default: worker, Call } = await import("../worker/index");

const file = "file_abcd1234";
const signed = "slrtx_abcd1234";
const voiced = "asrtx_abcd1234";
const query = `/api/read?file=${file}&signed=${signed}&voiced=${voiced}`;
const clip = { method: "POST", headers: { "content-type": "video/mp4" }, body: "video" };
const ready = { id: file, status: "ready", duration_sec: 12 };

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Run the real Worker routes and cleanup object with local storage and a scripted Sign-Speak service. */
function setup(service: (route: string) => Response) {
  const events: string[] = [];
  const kept = new Map<string, unknown>();
  const storage = {
    get: async (k: string) => kept.get(k),
    put: async (k: string, v: unknown) => void kept.set(k, v),
    setAlarm: vi.fn(async () => { events.push("alarm"); }),
    deleteAll: async () => kept.clear(),
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.slice("/v1".length);
    if (path === "/usage") return Response.json({ data: [] });
    const route = `${init.method} ${path}`;
    events.push(route);
    return service(route);
  });
  const call = new (Call as unknown as new (ctx: unknown, env: unknown) => InstanceType<typeof Call>)({ storage }, { SIGN_SPEAK_API_KEY: "mock" });
  const env = {
    SIGN_SPEAK_API_KEY: "mock",
    METER: { idFromName: String, get: () => ({ take: async () => true }) },
    CALL: { idFromName: String, get: () => call },
  } as unknown as Env;
  const waiting: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => waiting.push(p) } as unknown as ExecutionContext;
  const request = async (path: string, init?: RequestInit) => {
    const response = await worker.fetch(new Request(`https://example.org${path}`, init) as Parameters<typeof worker.fetch>[0], env, ctx);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await Promise.all(waiting);
    return response;
  };
  return { call, storage, kept, events, request };
}

it("arms cleanup before processing and removes a recording when polling fails", async () => {
  const { request, events } = setup((route) => {
    if (route === "POST /files") return Response.json({ id: file, status: "processing" });
    if (route === `GET /files/${file}`) return Response.json({ error: { message: "private words" } }, { status: 422 });
    return new Response(null, { status: 204 });
  });
  const result = request("/api/read", clip);
  await vi.advanceTimersByTimeAsync(500);
  expect((await result).status).toBe(502);
  expect(events).toEqual(["POST /files", "alarm", `GET /files/${file}`, `DELETE /files/${file}`]);
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("private words");
});

it("deletes immediately and never starts a reading if the backup alarm failed", async () => {
  const { request, storage, events, kept } = setup(() => Response.json(ready));
  storage.setAlarm.mockRejectedValueOnce(new Error("storage unavailable"));
  expect((await request("/api/read", clip)).status).toBe(500);
  expect(events).toEqual(["POST /files", `DELETE /files/${file}`]);
  expect(kept.size).toBe(0);
});

it("retries scheduling if both the alarm and immediate deletion failed", async () => {
  const { request, storage, events, kept } = setup((route) => {
    if (route === "POST /files") return Response.json(ready);
    throw new Error("offline");
  });
  storage.setAlarm.mockRejectedValueOnce(new Error("storage unavailable"));
  expect((await request("/api/read", clip)).status).toBe(500);
  expect(events).toEqual(["POST /files", `DELETE /files/${file}`, "alarm"]);
  expect(kept.get("file")).toBe(file);
});

it("does not cache a refused response or forward an opaque origin", async () => {
  const { request, events } = setup(() => Response.json(ready));
  const response = await request("/api/read", { ...clip, headers: { ...clip.headers, origin: "null" } });
  expect(response.status).toBe(403);
  expect(events).toEqual([]);
});

it("keeps the recording until both jobs finish, then removes it and forgets the ID", async () => {
  let status = "in_progress";
  const { request, kept, events } = setup((route) => {
    if (route === "POST /files") return Response.json(ready);
    if (route === "POST /sign/translations") return Response.json({ id: signed });
    if (route === "POST /audio/transcriptions") return Response.json({ id: voiced });
    if (route === `GET /sign/translations/${signed}`) return Response.json({ status, segments: [{ text: "a private line" }] });
    if (route === `GET /audio/transcriptions/${voiced}`) return Response.json({ status: "completed" });
    return new Response(null, { status: 204 });
  });
  const result = await request("/api/read", clip);
  expect(result.status).toBe(202);
  expect(await result.json()).toEqual({ file, signed, voiced });
  expect((await request(`/api/read?file=${file}`)).status).toBe(400);
  expect(await (await request(query)).json()).toMatchObject({ done: false });
  expect(events).not.toContain(`DELETE /files/${file}`);
  expect(kept.get("file")).toBe(file);
  status = "completed";
  expect(await (await request(query)).json()).toMatchObject({ done: true, signed: { segments: [{ text: "a private line" }] } });
  expect(events.at(-1)).toBe(`DELETE /files/${file}`);
  expect(kept.size).toBe(0);
});

it("preserves the file ID for an alarm retry and accepts an already deleted file", async () => {
  let offline = true;
  const { call, kept } = setup(() => {
    if (offline) throw new Error("offline");
    return new Response(null, { status: 404 });
  });
  await call.forget(file);
  await expect(call.alarm()).rejects.toThrow("Upload cleanup failed");
  expect(kept.get("file")).toBe(file);
  offline = false;
  await call.alarm();
  expect(kept.size).toBe(0);
});
