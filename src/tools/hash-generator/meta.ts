import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'hash-generator',
  title: "Hash Generator (SHA-256)",
  category: 'developer',
  order: 5,
  icon: 'fingerprint',
  quickLabel: "Hash a file",
  description: "Make SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text or files, and check a download against a published checksum.",
  keywords: ["hash", "sha256", "sha-256", "sha1", "sha512", "checksum", "digest", "verify"],
  accepts: [],
  destructive: false,
  worker: true,
  related: ["base64", "uuid-generator", "url-encode"],
  faqs: [
    { question: "Why is MD5 not offered?", answer: "Hashes are computed with your browser’s built-in Web Crypto, which deliberately leaves out broken algorithms like MD5." },
    { question: "How do I verify a download?", answer: "Choose the file, then paste the checksum from the publisher into the compare box. A match means the file is intact." },
    { question: "Is the file uploaded to hash it?", answer: "No. The file is read and hashed by a background worker on your device." },
  ],
};

export default meta;
