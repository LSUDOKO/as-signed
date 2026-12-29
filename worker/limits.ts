import { DurableObject } from "cloudflare:workers";
import { api } from "./signspeak";

/** What one visitor and all visitors together may use in a day. The credit is finite and the site is open. */
export const LIMITS = {
  read: { each: 40, all: 500 },
  sign: { each: 40, all: 300 },
  say: { each: 40, all: 400 },
  compare: { each: 150, all: 3000 },
  live: { each: 10, all: 80 },
} as const;
export type Meterable = keyof typeof LIMITS;

export class Meter extends DurableObject<Env> {
  /** True when there is room. Counts are kept per day under a hash, and yesterday's are removed. */
  async take(kind: Meterable, visitor: string): Promise<boolean> {
    const day = new Date().toISOString().slice(0, 10);
    if ((await this.ctx.storage.get("day")) !== day) {
      await this.ctx.storage.deleteAll();
      await this.ctx.storage.put("day", day);
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day}:${visitor}`));
    const who = Array.from(new Uint8Array(digest, 0, 8), (b) => b.toString(16)).join("");
    const [mine, all] = [`${kind}:${who}`, `${kind}:all`];
    const used = await this.ctx.storage.get<number>([mine, all]);
    const [a, b] = [used.get(mine) ?? 0, used.get(all) ?? 0];
    if (a >= LIMITS[kind].each || b >= LIMITS[kind].all) return false;
    await this.ctx.storage.put({ [mine]: a + 1, [all]: b + 1 });
    return true;
  }
}

/** Longest live session. The server ends it even if the page never does. */
export const LIVE_MINUTES = 5;

type Minted = { client_secret: { value: string }; ice_servers: RTCIceServer[] };

/** One live session. It holds the client secret, so the page never sees a credential. */
export class Call extends DurableObject<Env> {
  async open(): Promise<RTCIceServer[]> {
    const session = {
      modalities: ["slr", "asr"],
      slr: {
        model: "iris.5.view",
        interim: { model: "iris.5.glimpse", rate_hz: 3 },
        sign_activity_detection: { enabled: true, autotrigger: true },
      },
      asr: { model: "asr.1" },
    };
    const res = await api(this.env.SIGN_SPEAK_API_KEY, "POST", "/realtime/client_secrets", { session, expires_after_seconds: 120 }, { "sign-speak-beta": "sign-activity-detection" });
    const minted: Minted = await res.json();
    await this.ctx.storage.put("secret", minted.client_secret.value);
    await this.ctx.storage.setAlarm(Date.now() + 10 * 60_000);
    return minted.ice_servers;
  }

  async offer(sdp: string): Promise<string> {
    const secret = await this.ctx.storage.get<string>("secret");
    if (!secret || (await this.ctx.storage.get("url"))) throw new Error("This live session was already used.");
    const res = await api(secret, "POST", "/realtime/calls", sdp, { "content-type": "application/sdp" });
    await this.ctx.storage.put("url", new URL(res.headers.get("location")!, "https://api.sign-speak.com/v1/").pathname.replace(/^\/v1/, ""));
    await this.ctx.storage.setAlarm(Date.now() + LIVE_MINUTES * 60_000);
    return res.text();
  }

  async hangup(): Promise<void> {
    const url = await this.ctx.storage.get<string>("url");
    // Already ended is as good as ended.
    if (url) await api(this.env.SIGN_SPEAK_API_KEY, "DELETE", url).catch(() => {});
    await this.ctx.storage.deleteAll();
  }

  override alarm() {
    return this.hangup();
  }
}
