/** UUID v4 / v7 generation (RFC 9562) using crypto.getRandomValues. */

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const fmt = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

export function uuidV4(rand: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const b = rand(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  return fmt(hex(b));
}

let lastMs = -1;
let seq = 0;

/** Time-ordered UUID: 48-bit Unix ms timestamp, then randomness; monotonic within the same ms. */
export function uuidV7(now: number = Date.now(), rand: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const b = rand(new Uint8Array(16));
  if (now === lastMs) {
    seq = (seq + 1) & 0xfff;
  } else {
    lastMs = now;
    seq = ((b[6] ?? 0) << 4) & 0x7ff; // random start, leaves headroom for increments
  }
  const ms = BigInt(now);
  for (let i = 0; i < 6; i += 1) b[i] = Number((ms >> BigInt(8 * (5 - i))) & 0xffn);
  b[6] = 0x70 | ((seq >> 8) & 0x0f);
  b[7] = seq & 0xff;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  return fmt(hex(b));
}

export interface UuidFormat {
  readonly uppercase: boolean;
  readonly hyphens: boolean;
  readonly braces: boolean;
}

export function formatUuid(id: string, f: UuidFormat): string {
  let s = f.hyphens ? id : id.replace(/-/g, '');
  if (f.uppercase) s = s.toUpperCase();
  return f.braces ? `{${s}}` : s;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
