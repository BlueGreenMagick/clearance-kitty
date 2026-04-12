import { createHash } from "node:crypto";

export function deterministicUUID(obj: Record<string, unknown>, salt?: string): string {
  const sortedKeys = Object.keys(obj).sort();
  const stable: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    stable[key] = obj[key];
  }

  const hash = createHash("sha256")
    .update(JSON.stringify(stable))
    .update(salt ?? "")
    .digest();

  // Copy first 16 bytes to avoid mutating Node's pooled buffer
  const bytes = Uint8Array.prototype.slice.call(hash, 0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80; // version 8 (custom)
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx

  const hex = Buffer.from(bytes).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
