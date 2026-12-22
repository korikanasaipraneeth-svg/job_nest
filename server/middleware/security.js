/**
 * High-level API Security Middleware
 * - Global & per-endpoint sliding-window rate limiting with standard headers
 * - SQL Injection, Null-Byte, and Prototype Pollution guard
 */

const globalRateStore = new Map();

// Periodically prune expired rate-limit entries to prevent memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of globalRateStore.entries()) {
    if (now > entry.resetAt) {
      globalRateStore.delete(key);
    }
  }
}, 60 * 1000).unref();

/**
 * Global API rate limiter for /api/* routes.
 * Default: 120 requests per 60 seconds per IP.
 */
export function globalApiRateLimit(
  maxRequests = Number(process.env.API_RATE_LIMIT_MAX || 120),
  windowMs = Number(process.env.API_RATE_LIMIT_WINDOW_MS || 60 * 1000)
) {
  return (req, res, next) => {
    if (req.path === '/health/live' || req.path === '/health/ready') {
      return next();
    }

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `global:${ip}`;
    const now = Date.now();
    const entry = globalRateStore.get(key);

    if (!entry || now > entry.resetAt) {
      const resetAt = now + windowMs;
      globalRateStore.set(key, { count: 1, resetAt });
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(maxRequests - 1));
      res.setHeader('X-RateLimit-Reset', String(Math.ceil(resetAt / 1000)));
      return next();
    }

    entry.count += 1;
    const remaining = Math.max(0, maxRequests - entry.count);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Too many API requests. Please slow down and try again shortly.',
        retryAfterSeconds: retryAfterSec,
      });
    }

    return next();
  };
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const SQLI_PATTERNS = [
  /(%27|')\s*(OR|AND)\s+[\w\d'"]+\s*=\s*[\w\d'"]+/i,
  /\bUNION\b\s+(ALL\s+)?\bSELECT\b/i,
  /\b(DROP|TRUNCATE|ALTER)\b\s+\b(TABLE|DATABASE|SCHEMA|INDEX)\b/i,
  /\b(INSERT\s+INTO|DELETE\s+FROM)\b/i,
  /;\s*(DROP|DELETE|UPDATE|INSERT|ALTER|EXEC|EXECUTE)\b/i,
  /(--|\/\*|\*\/)\s*(SELECT|UNION|DROP|DELETE|INSERT|UPDATE|OR|AND)\b/i,
  /\b(SLEEP|BENCHMARK|WAITFOR\s+DELAY|XP_CMDSHELL)\b/i,
  // eslint-disable-next-line no-control-regex
  /\x00/,
];

const FREE_TEXT_FIELDS = new Set([
  'resumeText',
  'jobDescription',
  'description',
  'content',
  'contentText',
  'summary',
  'bio',
  'answer',
  'question',
  'text',
  'message',
  'fileBase64',
  'imageBase64',
  'password',
  'newPassword',
  'currentPassword',
]);

function scanValueForThreats(val, depth = 0, keyName = '') {
  if (depth > 10 || val == null) return null;

  if (typeof val === 'string') {
    if (/\x00/.test(val)) {
      return 'Null-byte payload detected.';
    }
    if (FREE_TEXT_FIELDS.has(keyName)) {
      return null;
    }
    for (const pattern of SQLI_PATTERNS) {
      if (pattern.test(val)) {
        return 'Potential SQL injection or null-byte payload detected.';
      }
    }
    return null;
  }

  if (Array.isArray(val)) {
    for (const item of val) {
      const threat = scanValueForThreats(item, depth + 1, keyName);
      if (threat) return threat;
    }
    return null;
  }

  if (typeof val === 'object') {
    for (const key of Object.keys(val)) {
      if (DANGEROUS_KEYS.has(key)) {
        return 'Prototype pollution key detected.';
      }
      const threat = scanValueForThreats(val[key], depth + 1, key);
      if (threat) return threat;
    }
  }

  return null;
}

/**
 * Inspects req.body, req.query, and req.params for SQL injection,
 * null-byte injection, and prototype pollution attempts.
 */
export function sqlInjectionGuardMiddleware(req, res, next) {
  const sources = [req.body, req.query, req.params];
  for (const src of sources) {
    const threat = scanValueForThreats(src);
    if (threat) {
      console.warn(
        JSON.stringify({
          ts: new Date().toISOString(),
          level: 'warn',
          event: 'SECURITY_BLOCK',
          reason: threat,
          requestId: req.requestId,
          ip: req.ip || req.socket?.remoteAddress,
          method: req.method,
          path: req.originalUrl?.split('?')[0] || req.path,
        })
      );
      return res.status(400).json({
        error: 'Request rejected due to unsafe input characters or patterns.',
      });
    }
  }
  return next();
}
