import { DurableObject } from "cloudflare:workers";
import type { Word } from "../shared/types";

/** Letters and digits that are not mistaken for each other on a small screen. */
const LETTERS = "ACDEFHJKLMNPQRTUVWXY3479";
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => LETTERS[b % LETTERS.length]).join("");

const HOURS = 4;
/** How long one request waits for news. Some networks cut a silent connection after 20 seconds. */
export const WAIT = 15_000;
/** The live page repeats its word every 20 seconds. After this long without it, nobody is watching any more. */
export const STALE = 45_000;

/**
 * One watch. Whoever knows the code can send to it, and only the watch, with its own secret, can read.
 * The word and its sentence stay in memory and are never written to storage.
 */
export class Watch extends DurableObject<Env> {
  private seq = 0;
  private word: Word | null = null;
  private seen = 0;
  private fresh = 0;
  private waiting = new Set<() => void>();

  /** False when the code is in use. */
  async open(key: string): Promise<boolean> {
    if (await this.ctx.storage.get("key")) return false;
    await this.ctx.storage.put("key", key);
    await this.ctx.storage.setAlarm(Date.now() + HOURS * 3600_000);
    return true;
  }

  /** Answers when there is something newer than `after`, or when nothing came for a while. Null for a wrong key or an old code. */
  async listen(key: string, after: number): Promise<{ seq: number; word: Word | null } | null> {
    if (!key || key !== (await this.ctx.storage.get("key"))) return null;
    this.seen = Date.now();
    this.expire();
    if (this.seq === after) {
      await new Promise<void>((done) => {
        const end = () => { clearTimeout(timer); this.waiting.delete(end); done(); };
        const timer = setTimeout(end, WAIT);
        this.waiting.add(end);
      });
      this.seen = Date.now();
      this.expire();
    }
    return { seq: this.seq, word: this.word };
  }

  /** Null means that no session runs. Answers whether the watch is listening, or null when no watch has this code. */
  async send(word: Word | null): Promise<boolean | null> {
    if (!(await this.ctx.storage.get("key"))) return null;
    // Between two requests a watch is away for a moment.
    const listening = this.waiting.size > 0 || Date.now() - this.seen < 5000;
    this.fresh = Date.now();
    // The page repeating itself is not news. As news it would buzz again and undo a tap.
    if (this.seq === 0 || JSON.stringify(word) !== JSON.stringify(this.word)) this.set(word);
    return listening;
  }

  private set(word: Word | null) {
    this.word = word;
    this.seq = Math.max(this.seq + 1, Date.now());
    this.waiting.forEach((end) => end());
  }

  /** A laptop that sleeps or loses its network cannot say goodbye. Without this the watch would go on saying "Live now". */
  private expire() {
    if (this.word && Date.now() - this.fresh > STALE) this.set(null);
  }

  override alarm() {
    return this.ctx.storage.deleteAll();
  }
}
