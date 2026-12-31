/** One timed piece of text. `start` and `end` are seconds on the clock both sides share. */
export type Seg = { id: string; start: number; end: number; text: string };

/** What differs. Only things that would leave a listener with a wrong fact are raised. */
export type Kind = "same" | "number" | "opposite" | "condition" | "thing" | "missing";

/** One statement the person signed, next to the words that were voiced for it. */
export type Line = {
  id: string;
  /** Segment on the signed side this statement comes from. */
  signedId: string;
  /** An interpreter may take several segments to sign one spoken sentence. */
  signedIds?: string[];
  signed: string;
  /** Segments on the voiced side that carry it. Empty when it was not voiced. */
  voicedIds: string[];
  voiced: string;
  kind: Kind;
  /** The few words that matter on each side, always a real part of `signed` / `voiced`. */
  signedKey: string;
  voicedKey: string;
  /** Nothing was matched, and `voiced` is only the sentence that comes closest. In live mode the right one may still be on its way. */
  near?: boolean;
  /** The two sides differ, but not in a number, a "not" or a condition, so it is listed and not raised. */
  quiet?: boolean;
};

export type Compared =
  | { ok: true; lines: Line[] }
  /** The comparison could not run. Show both sides and claim nothing. */
  | { ok: false; reason: string };

/** Which way the interpreter worked: signing into a voice, or speech into signing. */
export type Way = "to-voice" | "to-asl";

export type Chat = (system: string, user: string) => Promise<string>;

/** What the watch shows. A quiet one stays dark and does not buzz. */
export type Word = { about: string; title: string; text: string; quiet?: boolean };
