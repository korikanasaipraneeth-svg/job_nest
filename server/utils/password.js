import crypto from 'crypto';

/**
 * Hardened Password Hashing & Verification Utility
 *
 * Uses Node.js built-in `crypto.scryptSync` with:
 * - 256-bit (32-byte) cryptographically random salt per password
 * - Explicit OWASP-aligned scrypt cost parameters (N=32768, r=8, p=1)
 * - 512-bit (64-byte) derived key length
 * - Unicode NFKC normalization for cross-platform consistency
 * - Optional server-side pepper via `process.env.PASSWORD_PEPPER`
 * - Constant-time comparison (`crypto.timingSafeEqual`)
 * - Self-describing versioned format: `scrypt$N=32768,r=8,p=1$<saltHex>$<hashHex>`
 * - Backward-compatible verification for legacy `<saltHex>:<hashHex>` hashes
 */

const SCRYPT_PARAMS = Object.freeze({
  N: 32768, // 2^15 CPU/memory cost (32 MiB)
  r: 8,     // Block size
  p: 1,     // Parallelization
  keyLen: 64,
  saltBytes: 32,
  maxmem: 64 * 1024 * 1024, // 64 MiB
});

const HASH_PREFIX = 'scrypt';

/**
 * Normalizes a password and applies an optional server-side pepper.
 * @param {string} password
 * @returns {string|Buffer}
 */
function preparePassword(password) {
  const normalized = password.normalize('NFKC');
  const pepper = process.env.PASSWORD_PEPPER;
  if (pepper && typeof pepper === 'string' && pepper.length > 0) {
    return crypto.createHmac('sha256', pepper).update(normalized, 'utf8').digest();
  }
  return normalized;
}

/**
 * Hashes a plaintext password using a fresh 256-bit random salt and hardened scrypt.
 * @param {string} password
 * @param {string} [salt] - Optional hex salt (defaults to 32 random bytes)
 * @returns {string} Versioned hash string
 */
export function hashPassword(password, salt = crypto.randomBytes(SCRYPT_PARAMS.saltBytes).toString('hex')) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string.');
  }
  if (typeof salt !== 'string' || salt.length === 0) {
    throw new TypeError('Salt must be a non-empty hex string.');
  }

  const input = preparePassword(password);
  const derivedKey = crypto.scryptSync(input, salt, SCRYPT_PARAMS.keyLen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
    maxmem: SCRYPT_PARAMS.maxmem,
  });

  const paramTag = `N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p}`;
  return `${HASH_PREFIX}$${paramTag}$${salt}$${derivedKey.toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored hash (supports both versioned and legacy formats).
 * @param {string} password
 * @param {string} stored
 * @returns {boolean}
 */
export function verifyPassword(password, stored) {
  if (typeof password !== 'string' || password.length === 0 || typeof stored !== 'string' || stored.length === 0) {
    return false;
  }

  try {
    // Versioned format: scrypt$N=32768,r=8,p=1$<saltHex>$<hashHex>
    if (stored.startsWith(`${HASH_PREFIX}$`)) {
      const parts = stored.split('$');
      if (parts.length !== 4) return false;

      const [, paramStr, salt, originalHashHex] = parts;
      if (!paramStr || !salt || !originalHashHex) return false;

      const params = parseScryptParams(paramStr);
      if (!params) return false;

      const origBuf = Buffer.from(originalHashHex, 'hex');
      if (origBuf.length === 0 || origBuf.length * 2 !== originalHashHex.length) {
        return false;
      }

      const input = preparePassword(password);
      const derivedBuf = crypto.scryptSync(input, salt, origBuf.length, {
        N: params.N,
        r: params.r,
        p: params.p,
        maxmem: Math.max(SCRYPT_PARAMS.maxmem, 128 * params.N * params.r * 2),
      });

      if (derivedBuf.length !== origBuf.length) return false;
      return crypto.timingSafeEqual(derivedBuf, origBuf);
    }

    // Legacy format: <saltHex>:<hashHex>
    if (stored.includes(':')) {
      const [salt, originalHashHex] = stored.split(':');
      if (!salt || !originalHashHex) return false;

      const origBuf = Buffer.from(originalHashHex, 'hex');
      if (origBuf.length === 0 || origBuf.length * 2 !== originalHashHex.length) {
        return false;
      }

      const derivedBuf = crypto.scryptSync(password, salt, origBuf.length);
      if (derivedBuf.length !== origBuf.length) return false;
      return crypto.timingSafeEqual(derivedBuf, origBuf);
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Returns true if the stored hash uses a legacy format or weaker parameters
 * and should be re-hashed on next successful login.
 * @param {string} stored
 * @returns {boolean}
 */
export function needsRehash(stored) {
  if (typeof stored !== 'string' || !stored.startsWith(`${HASH_PREFIX}$`)) {
    return true;
  }
  const parts = stored.split('$');
  if (parts.length !== 4) return true;
  const params = parseScryptParams(parts[1]);
  if (!params) return true;
  return (
    params.N < SCRYPT_PARAMS.N ||
    params.r < SCRYPT_PARAMS.r ||
    params.p < SCRYPT_PARAMS.p
  );
}

/**
 * Parses `N=32768,r=8,p=1` into validated integer parameters.
 * @param {string} paramStr
 * @returns {{ N: number, r: number, p: number } | null}
 */
function parseScryptParams(paramStr) {
  const map = {};
  for (const segment of paramStr.split(',')) {
    const [k, v] = segment.split('=');
    if (!k || !v) return null;
    const num = Number(v);
    if (!Number.isInteger(num) || num <= 0) return null;
    map[k] = num;
  }
  if (!map.N || !map.r || !map.p) return null;
  return { N: map.N, r: map.r, p: map.p };
}
