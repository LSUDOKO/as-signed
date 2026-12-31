import { phone } from "../phone";

export function saveText(what: "questions" | "replies" | "record" | "counts", text: string) {
  if (phone) return phone.share(text);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = `as-signed-${what}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const replyText = (replies: string[]) => ["Typed replies I confirmed", ...replies].join("\n\n");
