import type { Seg } from "../shared/types";

const BASE = "https://api.sign-speak.com/v1";

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

/** One request to Sign-Speak. A create request carries one Idempotency-Key, so a retry never bills twice. */
export async function api(key: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
  const form = body instanceof FormData;
  const init: RequestInit = {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      ...(method === "POST" ? { "idempotency-key": crypto.randomUUID() } : {}),
      ...(body && !form ? { "content-type": "application/json" } : {}),
      ...headers,
    },
    body: form ? body : typeof body === "string" ? body : body ? JSON.stringify(body) : undefined,
  };
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(BASE + path, init);
    if (res.ok) return res;
    const error = ((await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } }).error;
    const busy = res.status === 429 ? error?.code === "rate_limited" : res.status >= 500;
    if (!busy || attempt === 2) throw new ApiError(res.status, error?.code ?? "unknown", error?.message ?? `Sign-Speak answered ${res.status}`);
    const wait = Math.min(Number(res.headers.get("retry-after")) || 2 ** attempt, 8);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

export type JobStatus = "queued" | "in_progress" | "completed" | "failed" | "canceled";
export type Job = {
  id: string;
  status: JobStatus;
  model: string;
  text?: string | null;
  confidence?: number | null;
  segments?: Seg[];
  output?: { url?: string; download_url?: string } | null;
  error?: { code: string; message: string } | null;
};

export const job = async (key: string, path: string): Promise<Job> => (await api(key, "GET", path)).json();
