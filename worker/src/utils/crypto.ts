/**
 * Cryptographic utilities using standard Web Crypto APIs (Cloudflare Workers compatible).
 * Password hashing is versioned (`pbkdf2_sha256$100000$...`) for future parameter upgrades.
 */

const PASSWORD_SCHEME_VERSION = 'pbkdf2_sha256';
const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers max supported PBKDF2 iterations
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;

const encoder = new TextEncoder();

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const byteA = i < a.length ? a[i] : 0;
    const byteB = i < b.length ? b[i] : 0;
    diff |= byteA ^ byteB;
  }
  return diff === 0;
}

export function constantTimeEqualStrings(a: string, b: string): boolean {
  return constantTimeEqualBytes(encoder.encode(a), encoder.encode(b));
}

export async function hashPassword(password: string): Promise<{
  storedHash: string;
  salt: string;
}> {
  const saltBytes = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(saltBytes);
  const saltB64 = toBase64Url(saltBytes);

  const derived = await derivePbkdf2(password, saltBytes, PBKDF2_ITERATIONS);
  const hashB64 = toBase64Url(derived);

  return {
    storedHash: `${PASSWORD_SCHEME_VERSION}$${PBKDF2_ITERATIONS}$${saltB64}$${hashB64}`,
    salt: saltB64,
  };
}

export async function verifyPassword(
  password: string,
  storedHash: string,
  fallbackSalt?: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4) {
    return false;
  }
  const [scheme, iterStr, saltFromHash, expectedHashB64] = parts;
  if (scheme !== PASSWORD_SCHEME_VERSION) {
    return false;
  }
  const iterations = Number.parseInt(iterStr, 10);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 100_000) {
    return false;
  }

  const saltB64 = saltFromHash || fallbackSalt || '';
  if (!saltB64 || !expectedHashB64) {
    return false;
  }

  const saltBytes = fromBase64Url(saltB64);
  const expectedBytes = fromBase64Url(expectedHashB64);
  const actualBytes = await derivePbkdf2(password, saltBytes, iterations);

  return constantTimeEqualBytes(actualBytes, expectedBytes);
}

async function derivePbkdf2(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    DERIVED_KEY_BITS
  );

  return new Uint8Array(bits);
}

export async function hmacSha256Base64Url(
  secret: string,
  message: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toBase64Url(new Uint8Array(signature));
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toBase64Url(new Uint8Array(digest));
}

export async function sha1Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', encoder.encode(value));
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function normalizeBangladeshPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+880')) return digits.slice(3);
  if (digits.startsWith('880') && digits.length >= 13) return digits.slice(2);
  return digits.replace(/\+/g, '');
}
