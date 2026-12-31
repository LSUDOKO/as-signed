import { compare } from "../shared/compare";
import { orElse, sarvam } from "../shared/sarvam";
import type { Chat, Seg } from "../shared/types";
import { funded } from "./credit";
import { LIMITS, type Meterable } from "./limits";
import { api, ApiError, job, type Job } from "./signspeak";
import { newCode } from "./watch";

export { Call, Meter } from "./limits";
export { Watch } from "./watch";

const MAX_BYTES = 50 * 1024 * 1024;
/** Three minutes, and a little room for a live session that ends a moment late. */
const MAX_SECONDS = 190;

class Refused extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const text = (v: unknown, max: number, what: string): string => {
  if (typeof v !== "string" || !v.trim()) throw new Refused(400, `${what} is empty.`);
  if (v.length > max) throw new Refused(400, `${what} is too long. The limit is ${max} characters.`);
  return v.trim();
};

const segs = (v: unknown, what: string): Seg[] => {
  if (!Array.isArray(v) || v.length > 150) throw new Refused(400, `${what} must be a list of up to 150 lines.`);
  return v.map((s, i) => ({ id: String(s?.id ?? i).slice(0, 80), start: Number(s?.start) || 0, end: Number(s?.end) || 0, text: text(s?.text, 600, what) }));
};

const id = (v: string | null, prefix: string) => {
  if (v && !new RegExp(`^${prefix}_[A-Za-z0-9]{8,64}$`).test(v)) throw new Refused(400, "That is not a job id.");
  return v;
};

/** Sarvam first. If it is busy or down, an open model on Cloudflare does the same work. In a live session it gets seconds, not most of a minute. */
const chatWith = (env: Env, live: boolean): Chat => orElse(live ? sarvam(env.SARVAM_API_KEY, 0, 6000) : sarvam(env.SARVAM_API_KEY), async (system, user) => {
  console.warn("Sarvam failed, using Workers AI.");
  const out = (await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    temperature: 0,
    max_tokens: 3000,
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
  })) as { response: unknown };
  return typeof out.response === "string" ? out.response : JSON.stringify(out.response);
}, live);

async function upload(req: Request, env: Env): Promise<string> {
  const key = env.SIGN_SPEAK_API_KEY;
  const type = req.headers.get("content-type") ?? "";
  if (!/^(video|audio)\//.test(type)) throw new Refused(415, "Send a video or audio file.");
  if (Number(req.headers.get("content-length")) > MAX_BYTES) throw new Refused(413, "That file is over 50 MB. Trim it, or record a shorter one.");
  const bytes = await req.arrayBuffer();
  if (!bytes.byteLength) throw new Refused(400, "That file is empty.");
  if (bytes.byteLength > MAX_BYTES) throw new Refused(413, "That file is over 50 MB. Trim it, or record a shorter one.");
  const form = new FormData();
  form.append("purpose", "input"); // Sign-Speak refuses a file that arrives before its purpose.
  form.append("file", new Blob([bytes], { type }), `clip.${type.split(/[/;]/)[1]}`);
  type Stored = { id: string; status: string; duration_sec?: number | null; error?: { message: string } | null };
  let file: Stored = await (await api(key, "POST", "/files", form)).json();
  const fileId = file.id;
  const schedule = () => env.CALL.get(env.CALL.idFromName(fileId)).forget(fileId);
  let scheduled = false;
  try {
    // A poll can time out, return unreadable JSON, or outlive the page. Arm cleanup first.
    await schedule();
    scheduled = true;
    for (let i = 0; file.status === "processing" && i < 40; i++) {
      await new Promise((r) => setTimeout(r, 500));
      file = await (await api(key, "GET", `/files/${fileId}`)).json();
    }
    if (file.status !== "ready" || (file.duration_sec ?? Infinity) > MAX_SECONDS) {
      throw new Refused(422, file.status === "ready" ? "That recording is over 3 minutes. Trim it and try again." : (file.error?.message ?? "Sign-Speak could not read that file."));
    }
    return fileId;
  } catch (e) {
    // Also covers a failure to schedule the alarm itself.
    try {
      await api(key, "DELETE", `/files/${fileId}`);
    } catch {
      if (!scheduled) await schedule().catch(() => console.error("Upload cleanup could not be scheduled."));
    }
    throw e;
  }
}

const side = (j: Job | null) => j && { status: j.status, model: j.model, confidence: j.confidence ?? null, segments: (j.segments ?? []).filter((s) => s.text.trim()), error: j.error?.message ?? null };
const over = (j: Job | null) => !j || ["completed", "failed", "canceled"].includes(j.status);

async function route(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const key = env.SIGN_SPEAK_API_KEY;
  const at = `${req.method} ${url.pathname}`;
  const take = async (kind: Meterable) => {
    // One home gets a whole IPv6 network, so only the first half of such an address counts.
    const ip = req.headers.get("cf-connecting-ip") ?? "local";
    const visitor = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
    const ok = await env.METER.get(env.METER.idFromName("all")).take(kind, visitor);
    if (!ok) throw new Refused(429, `Today's limit for this is used up (${LIMITS[kind].each} a day for each visitor). The samples still work, and it opens again at midnight UTC.`);
  };
  const credit = async () => {
    if (!(await funded(key))) throw new Refused(429, "Today's share of the Sign-Speak credit is used up. The samples still work, and more opens at midnight UTC.");
  };
  const body = () => req.json().catch(() => { throw new Refused(400, "That request is not JSON."); }) as Promise<Record<string, unknown>>;

  if (at === "GET /api/health") {
    const models = ((await (await api(key, "GET", "/models")).json()) as { data: { id: string }[] }).data.map((m) => m.id);
    return Response.json({ ok: true, iris: models.filter((m) => m.startsWith("iris")) });
  }

  // Read a recording: the signing with IRIS 5, the voice with speech-to-text, both from the same file.
  if (at === "POST /api/read") {
    await take("read");
    const want = url.searchParams.get("want") ?? "both";
    if (want !== "voiced") await credit();
    const hint = url.searchParams.get("hint")?.slice(0, 200) || undefined;
    const pending = upload(req, env);
    // Give the Worker time to register the file even if the browser disconnects mid-upload.
    ctx.waitUntil(pending.catch(() => {}));
    const file = await pending;
    const start = async (path: string, model: string) => ((await (await api(key, "POST", path, { model, input: { file_id: file }, hint })).json()) as Job).id;
    const [signed, voiced] = await Promise.all([
      want !== "voiced" ? start("/sign/translations", want === "signed" ? "iris.5.glance" : "iris.5.gaze") : null,
      want !== "signed" ? start("/audio/transcriptions", "asr.1") : null,
    ]).catch(async (e) => {
      await api(key, "DELETE", `/files/${file}`).catch(() => {});
      throw e;
    });
    return Response.json({ file, signed, voiced }, { status: 202 });
  }
  if (at === "GET /api/read") {
    const [file, s, v] = [id(url.searchParams.get("file"), "file"), id(url.searchParams.get("signed"), "slrtx"), id(url.searchParams.get("voiced"), "[a-z]+")];
    if (!s && !v) throw new Refused(400, "Supply at least one reading job.");
    const [signed, voiced] = await Promise.all([s ? job(key, `/sign/translations/${s}`) : null, v ? job(key, `/audio/transcriptions/${v}`) : null]);
    const done = over(signed) && over(voiced);
    // The recording is only kept until both sides have been read.
    if (done && file) ctx.waitUntil(env.CALL.get(env.CALL.idFromName(file)).hangup().catch(() => console.error("Upload cleanup deferred to the alarm.")));
    return Response.json({ done, signed: side(signed), voiced: side(voiced) });
  }

  if (at === "POST /api/compare") {
    await take("compare");
    const b = await body();
    return Response.json(await compare(segs(b.signed, "Signed text"), segs(b.voiced, "Voiced text"), chatWith(env, b.live === true), b.way === "to-asl" ? "to-asl" : "to-voice"));
  }

  // An avatar signs a piece of English. A solid background makes the video about forty times smaller.
  if (at === "POST /api/sign") {
    await credit();
    await take("sign");
    const j: Job = await (await api(key, "POST", "/sign/generations", { model: "slg.3.md", input: { text: text((await body()).text, 400, "Text") }, avatar: "v2-subject-2", background: "solid", background_color: "#0D1122" })).json();
    return Response.json({ id: j.id }, { status: 202 });
  }
  if (at === "GET /api/sign") {
    const j = await job(key, `/sign/generations/${id(url.searchParams.get("id") ?? "", "slggen")}`);
    return Response.json({ status: j.status, url: j.output?.url ?? j.output?.download_url ?? null, error: j.error?.message ?? null });
  }

  if (at === "POST /api/say") {
    await take("say");
    const b = await body();
    const audio = await api(key, "POST", "/audio/speech", { input: text(b.text, 600, "Text"), voice: b.voice === "male" ? "default-male" : "default-female" });
    return new Response(audio.body, { headers: { "content-type": "audio/mpeg" } });
  }

  // The signer says IRIS misread a line, and chose to send the right words back.
  if (at === "POST /api/feedback") {
    await take("compare");
    const b = await body();
    await api(key, "POST", "/feedback", { segment_id: text(b.segment, 100, "Segment"), rating: "bad", correction: text(b.correction, 600, "Correction") });
    return new Response(null, { status: 204 });
  }

  // The page says so before it asks for the camera.
  if (at === "GET /api/open") return Response.json({ open: await funded(key) });
  if (at === "POST /api/live") {
    await credit();
    await take("live");
    const call = crypto.randomUUID();
    return Response.json({ call, iceServers: await env.CALL.get(env.CALL.idFromName(call)).open(url.searchParams.get("way") === "to-asl" ? "to-asl" : "to-voice") });
  }
  const live = url.pathname.match(/^\/api\/live\/([0-9a-f-]{36})$/)?.[1];
  if (live) {
    const call = env.CALL.get(env.CALL.idFromName(live));
    if (req.method === "POST") return new Response(await call.offer(text(await req.text(), 100_000, "Offer")), { headers: { "content-type": "application/sdp" } });
    if (req.method === "DELETE") {
      await call.hangup();
      return new Response(null, { status: 204 });
    }
  }

  // A watch asks for a code and shows it. The live page sends its alerts to that code, and only the watch can read them.
  const watch = (code: string) => env.WATCH.get(env.WATCH.idFromName(code));
  if (at === "POST /api/watch") {
    await take("watch");
    const secret = crypto.randomUUID();
    for (;;) {
      const code = newCode();
      if (await watch(code).open(secret)) return Response.json({ code, key: secret }, { status: 201 });
    }
  }
  const code = url.pathname.match(/^\/api\/watch\/([A-Z0-9]{6})$/)?.[1];
  if (code && req.method === "GET") {
    const news = await watch(code).listen(req.headers.get("x-watch-key") ?? "", Number(url.searchParams.get("after")) || 0);
    if (!news) throw new Refused(404, "This code has ended.");
    return Response.json(news);
  }
  if (code && req.method === "POST") {
    await take("watch");
    const { word } = await body() as { word?: Record<string, unknown> | null };
    const heard = await watch(code).send(word ? { about: text(word.about, 200, "About"), title: text(word.title, 200, "Title"), text: text(word.text, 600, "Text"), ...(word.quiet === true && { quiet: true }) } : null);
    if (heard === null) throw new Refused(404, "No watch shows this code. Check the letters, or open the watch app again.");
    return Response.json({ listening: heard });
  }
  throw new Refused(404, "There is nothing here.");
}

/** Safari plays a video only when it can ask for a part of it, and static assets always answer with the whole file. */
export async function part(req: Request, whole: Response): Promise<Response> {
  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range || whole.status !== 200 || (!range[1] && !range[2])) return whole;
  const bytes = await whole.arrayBuffer();
  const size = bytes.byteLength;
  const from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const to = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  const headers = new Headers(whole.headers);
  if (from > to) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  headers.set("content-range", `bytes ${from}-${to}/${size}`);
  headers.set("content-length", String(to - from + 1));
  headers.set("accept-ranges", "bytes");
  return new Response(bytes.slice(from, to + 1), { status: 206, headers });
}

function failure(e: unknown): Response {
  if (e instanceof Refused) return Response.json({ error: e.message }, { status: e.status });
  // Provider errors can quote a person's words. Keep those out of Worker logs.
  console.error(e instanceof ApiError ? `Sign-Speak ${e.status} ${e.code}` : "API request failed.");
  if (e instanceof ApiError) return Response.json({ error: e.code === "quota_exceeded" || e.status === 402 ? "The Sign-Speak credit for this demo is used up. The samples still work." : `Sign-Speak: ${e.message}` }, { status: 502 });
  return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return part(req, await env.ASSETS.fetch(req));
    // The page and the API share one address, so another site has no reason to call this.
    const origin = req.headers.get("origin");
    const foreign = origin && origin !== url.origin && !/^https?:\/\/localhost(:\d+)?$/.test(origin);
    const response = foreign ? Response.json({ error: "Not from this site." }, { status: 403 }) : await route(req, env, ctx).catch(failure);
    // Covers transcripts, temporary links, device credentials and error messages alike.
    response.headers.set("cache-control", "no-store");
    return response;
  },
} satisfies ExportedHandler<Env>;
