/**
 * Browsers record WebM as a stream, without its length, and Sign-Speak refuses a file it cannot measure.
 * This writes the length into the header: the Info element gets a Duration of `ms`.
 */
export function withDuration(bytes: Uint8Array<ArrayBuffer>, ms: number): Uint8Array<ArrayBuffer> {
  const find = (id: number[], from: number, to: number) => {
    for (let i = from; i <= to - id.length; i++) if (id.every((b, k) => bytes[i + k] === b)) return i;
    return -1;
  };
  const info = find([0x15, 0x49, 0xa9, 0x66], 0, Math.min(bytes.length, 4096));
  if (info < 0) return bytes;
  // An EBML size: the leading zero bits of the first byte say how many bytes it takes.
  const at = info + 4;
  const width = Math.clz32(bytes[at]!) - 23;
  let size = bytes[at]! & (0xff >> width);
  for (let i = 1; i < width; i++) size = size * 256 + bytes[at + i]!;
  const start = at + width;
  const duration = new Uint8Array(11);
  duration.set([0x44, 0x89, 0x88]);
  new DataView(duration.buffer).setFloat64(3, ms);
  const old = find([0x44, 0x89], start, start + size);
  if (old >= 0) {
    if (bytes[old + 2] !== 0x88) return bytes;
    bytes.set(duration, old);
    return bytes;
  }
  // Write the new size in eight bytes, which is always wide enough.
  const wide = new Uint8Array(8);
  new DataView(wide.buffer).setBigUint64(0, BigInt(size + 11) | (1n << 56n));
  const out = new Uint8Array(bytes.length + 8 - width + 11);
  out.set(bytes.subarray(0, at));
  out.set(wide, at);
  out.set(duration, at + 8);
  out.set(bytes.subarray(start), at + 19);
  return out;
}

export async function recording(parts: Blob[], type: string, ms: number): Promise<Blob> {
  const blob = new Blob(parts, { type });
  if (!type.includes("webm")) return blob;
  return new Blob([withDuration(new Uint8Array(await blob.arrayBuffer()), ms)], { type });
}
