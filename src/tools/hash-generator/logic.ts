/** Web Crypto hashing helpers. Pure except for crypto.subtle (available in pages, workers and Node 20+). */
export const ALGORITHMS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

export function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashBytes(data: BufferSource): Promise<Record<Algorithm, string>> {
  const entries = await Promise.all(ALGORITHMS.map(async (a) => [a, toHex(await crypto.subtle.digest(a, data))] as const));
  return Object.fromEntries(entries) as Record<Algorithm, string>;
}

/** Normalise a pasted checksum ("SHA256 (x) = AB CD..." / uppercase / spaces) to bare lowercase hex. */
export function normaliseChecksum(input: string): string {
  const m = /[0-9a-f]{40,128}/i.exec(input.replace(/[\s:]/g, ''));
  return (m?.[0] ?? '').toLowerCase();
}

/** Which algorithm (if any) produced a matching hash. */
export function findMatch(hashes: Partial<Record<Algorithm, string>>, checksum: string): Algorithm | null {
  const want = normaliseChecksum(checksum);
  if (!want) return null;
  for (const a of ALGORITHMS) if (hashes[a] === want) return a;
  return null;
}
