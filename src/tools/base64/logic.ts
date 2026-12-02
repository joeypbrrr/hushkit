/** UTF-8 safe Base64 (standard and URL-safe). Pure; unit-tested. */

export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  const b64 = btoa(binary);
  return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
}

export class Base64Error extends Error {}

export function base64ToBytes(input: string): Uint8Array<ArrayBuffer> {
  let s = input.replace(/\s+/g, '').replace(/^data:[^,]*;base64,/i, '');
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  if (/[^A-Za-z0-9+/=]/.test(s)) {
    const bad = /[^A-Za-z0-9+/=]/.exec(s)?.[0] ?? '';
    throw new Base64Error(`“${bad}” is not a Base64 character.`);
  }
  s = s.replace(/=+$/, '');
  if (s.length % 4 === 1) throw new Base64Error('The text has the wrong length for Base64. It may be cut off.');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  const binary = atob(s);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

export function encodeText(text: string, urlSafe = false): string {
  return bytesToBase64(new TextEncoder().encode(text), urlSafe);
}

/** Decodes Base64 to UTF-8 text; throws if the bytes are not valid UTF-8 (i.e. binary data). */
export function decodeText(b64: string): string {
  const bytes = base64ToBytes(b64);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Base64Error('This decodes to binary data, not text. Use “Decode to file” to download it.');
  }
}
