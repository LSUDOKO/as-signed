import type { Chat } from "./types";

/** Sarvam's 105B chat model, asked for repeatable answers. */
export const sarvam = (key: string, patience = 3000, timeout = 40_000): Chat => async (system, user) => {
  const ask = () => fetch("https://api.sarvam.ai/v1/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-105b",
      temperature: 0,
      max_tokens: 3000,
      reasoning_effort: null,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(timeout),
  });
  let res = await ask();
  // The account allows 60 requests a minute, so a busy moment is worth a short wait.
  for (let wait = 1500; res.status === 429 && wait <= patience; wait *= 2) {
    await new Promise((r) => setTimeout(r, wait));
    res = await ask();
  }
  if (!res.ok) throw new Error(`language model answered ${res.status}`);
  const body = (await res.json()) as { choices: { message: { content: string } }[] };
  return body.choices[0]!.message.content;
};

/** Use the spare model when the first one fails. With `stay`, one failure is enough for the rest of this comparison: someone is waiting. */
export const orElse = (first: Chat, spare: Chat, stay = false): Chat => {
  let down = false;
  return async (system, user) => {
    if (!down) {
      try { return await first(system, user); }
      catch { down = stay; }
    }
    return spare(system, user);
  };
};
