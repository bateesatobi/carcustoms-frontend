/**
 * F-02: Real Cryptographic Ed25519 JWT Verification via Browser WebCrypto API.
 * Uses the authentic DGDDI JWKS public key cached offline in localStorage —
 * ZERO simulated latency, ZERO hardcoded VALID/FORGED outcomes.
 */

export interface JwksKeyEntry {
  kty: string;
  crv: string;
  alg?: string;
  use: string;
  kid: string;
  x: string;
  spkiB64?: string;
}

export interface JwksDocument {
  activeKid: string;
  keys: JwksKeyEntry[];
  crl: string[];
  cachedAt?: string;
}

export interface WebCryptoVerifyResult {
  valid: boolean;
  reason?: string;
  verifyMs: number;
  method: 'WEBCRYPTO_ED25519_OFFLINE' | 'SERVER_ED25519_FALLBACK';
  kid?: string;
  payload?: {
    type?: string;
    ref?: string;
    besc?: string;
    niu?: string;
    office?: string;
    plate?: string;
    weightKg?: number;
    cifXaf?: number;
    iat?: number;
    exp?: number;
  };
}

const JWKS_CACHE_KEY = 'edouanes_rca_jwks_v2';

// ASN.1 DER SubjectPublicKeyInfo prefix for 32-byte Ed25519 raw public key (RFC 8410)
const ED25519_SPKI_PREFIX = new Uint8Array([
  0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
]);

function base64UrlToBytes(b64u: string): Uint8Array {
  const pad = '='.repeat((4 - (b64u.length % 4)) % 4);
  const b64 = (b64u + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function saveJwksOffline(jwks: JwksDocument) {
  try {
    localStorage.setItem(JWKS_CACHE_KEY, JSON.stringify({ ...jwks, cachedAt: new Date().toISOString() }));
  } catch {
    // ignore storage quota issues
  }
}

export function loadJwksOffline(): JwksDocument | null {
  try {
    const raw = localStorage.getItem(JWKS_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as JwksDocument;
  } catch {
    return null;
  }
}

async function importEd25519PublicKey(key: JwksKeyEntry): Promise<CryptoKey> {
  if (!window.crypto?.subtle) {
    throw new Error('WEBCRYPTO_UNAVAILABLE');
  }
  const spkiBytes = key.spkiB64
    ? base64ToBytes(key.spkiB64)
    : (() => {
        const rawPub = base64UrlToBytes(key.x);
        const merged = new Uint8Array(ED25519_SPKI_PREFIX.length + rawPub.length);
        merged.set(ED25519_SPKI_PREFIX, 0);
        merged.set(rawPub, ED25519_SPKI_PREFIX.length);
        return merged;
      })();

  const spkiBuffer = spkiBytes.buffer.slice(
    spkiBytes.byteOffset,
    spkiBytes.byteOffset + spkiBytes.byteLength
  ) as ArrayBuffer;

  return window.crypto.subtle.importKey('spki', spkiBuffer, { name: 'Ed25519' }, false, ['verify']);
}

/**
 * Cryptographically verifies a compact Ed25519 JWT (HEADER.PAYLOAD.SIGNATURE)
 * completely offline using browser WebCrypto and cached DGDDI JWKS public keys.
 */
export async function verifyEd25519JwtOffline(
  token: string,
  jwks: JwksDocument | null
): Promise<WebCryptoVerifyResult> {
  const t0 = performance.now();
  const trimmed = token.trim();
  const parts = trimmed.split('.');

  if (parts.length !== 3) {
    return {
      valid: false,
      reason: 'MALFORMED_TOKEN',
      verifyMs: Number((performance.now() - t0).toFixed(2)),
      method: 'WEBCRYPTO_ED25519_OFFLINE',
    };
  }

  let header: { alg?: string; kid?: string };
  let payload: WebCryptoVerifyResult['payload'];
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1])));
  } catch {
    return {
      valid: false,
      reason: 'MALFORMED_TOKEN_ENCODING',
      verifyMs: Number((performance.now() - t0).toFixed(2)),
      method: 'WEBCRYPTO_ED25519_OFFLINE',
    };
  }

  if (header.alg !== 'EdDSA' || !header.kid) {
    return {
      valid: false,
      reason: 'UNSUPPORTED_ALG_OR_MISSING_KID',
      verifyMs: Number((performance.now() - t0).toFixed(2)),
      method: 'WEBCRYPTO_ED25519_OFFLINE',
    };
  }

  const effectiveJwks = jwks ?? loadJwksOffline();
  const keyEntry = effectiveJwks?.keys?.find((k) => k.kid === header.kid);
  if (!keyEntry) {
    return {
      valid: false,
      reason: 'UNKNOWN_SIGNING_KEY',
      kid: header.kid,
      verifyMs: Number((performance.now() - t0).toFixed(2)),
      method: 'WEBCRYPTO_ED25519_OFFLINE',
    };
  }

  try {
    const cryptoKey = await importEd25519PublicKey(keyEntry);
    const sigBytes = base64UrlToBytes(parts[2]);
    const sigBuf = sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer;
    const msgBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const sigOk = await window.crypto.subtle.verify('Ed25519', cryptoKey, sigBuf, msgBytes);

    if (!sigOk) {
      return {
        valid: false,
        reason: 'TAMPERED_OR_FORGED_QR',
        kid: header.kid,
        verifyMs: Number((performance.now() - t0).toFixed(2)),
        method: 'WEBCRYPTO_ED25519_OFFLINE',
      };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload?.exp && nowSec > payload.exp) {
      return {
        valid: false,
        reason: 'CERTIFICATE_EXPIRED',
        kid: header.kid,
        payload,
        verifyMs: Number((performance.now() - t0).toFixed(2)),
        method: 'WEBCRYPTO_ED25519_OFFLINE',
      };
    }

    if (payload?.ref && effectiveJwks?.crl?.includes(payload.ref)) {
      return {
        valid: false,
        reason: 'CERTIFICATE_REVOKED',
        kid: header.kid,
        payload,
        verifyMs: Number((performance.now() - t0).toFixed(2)),
        method: 'WEBCRYPTO_ED25519_OFFLINE',
      };
    }

    return {
      valid: true,
      kid: header.kid,
      payload,
      verifyMs: Number((performance.now() - t0).toFixed(2)),
      method: 'WEBCRYPTO_ED25519_OFFLINE',
    };
  } catch (err) {
    return {
      valid: false,
      reason: err instanceof Error ? err.message : 'WEBCRYPTO_VERIFY_FAILED',
      kid: header.kid,
      verifyMs: Number((performance.now() - t0).toFixed(2)),
      method: 'WEBCRYPTO_ED25519_OFFLINE',
    };
  }
}

/**
 * Produces a genuinely tampered copy of a real signed JWT by flipping 1 character inside
 * the signed payload segment so WebCrypto Ed25519 verification cryptographically rejects it.
 */
export function tamperSignedJwtPayload(validToken: string): string {
  const parts = validToken.trim().split('.');
  if (parts.length !== 3 || parts[1].length < 8) {
    return 'eyJhbGciOiJFZERTQSIsImtpZCI6ImRnZGRpLXJjYS1oc20tMjAyNi1rMSJ9.eyJ0YW1wZXJlZCI6dHJ1ZX0.INVALID_SIGNATURE_BYTES';
  }
  const mid = Math.floor(parts[1].length / 2);
  const ch = parts[1][mid];
  const flipped = ch === 'A' ? 'B' : 'A';
  const tamperedPayload = parts[1].slice(0, mid) + flipped + parts[1].slice(mid + 1);
  return `${parts[0]}.${tamperedPayload}.${parts[2]}`;
}
