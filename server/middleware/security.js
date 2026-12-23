/**
 * High-level API Security Middleware
 * - Global & per-endpoint sliding-window rate limiting with standard headers
 * - SQL Injection, Null-Byte, and Prototype Pollution guard
 */

import { getRedisClient } from '../db/redis.js';

const globalRateStore = new Map();

export const RATE_LIMIT_POLICIES = {
  login: {
    max: Number(process.env.RL_LOGIN_MAX || 5),
    windowMs: Number(process.env.RL_LOGIN_WINDOW_MS || 15 * 60 * 1000),
    failClosed: true,
  },
  otp_generate: {
    max: Number(process.env.RL_OTP_GEN_MAX || 3),
    windowMs: Number(process.env.RL_OTP_GEN_WINDOW_MS || 10 * 60 * 1000),
    failClosed: true,
  },
  otp_verify: {
    max: Number(process.env.RL_OTP_VERIFY_MAX || 5),
    windowMs: Number(process.env.RL_OTP_VERIFY_WINDOW_MS || 10 * 60 * 1000),
    failClosed: true,
  },
  password_reset: {
    max: Number(process.env.RL_PW_RESET_MAX || 3),
    windowMs: Number(process.env.RL_PW_RESET_WINDOW_MS || 60 * 60 * 1000),
    failClosed: true,
  },
  general: {
    max: Number(process.env.API_RATE_LIMIT_MAX || 120),
    windowMs: Number(process.env.API_RATE_LIMIT_WINDOW_MS || 60 * 1000),
    failClosed: false,
  },
  search: {
    max: Number(process.env.RL_SEARCH_MAX || 30),
    windowMs: Number(process.env.RL_SEARCH_WINDOW_MS || 60 * 1000),
    failClosed: false,
  },
  upload: {
    max: Number(process.env.RL_UPLOAD_MAX || 10),
    windowMs: Number(process.env.RL_UPLOAD_WINDOW_MS || 60 * 1000),
    failClosed: false,
  },
  report: {
    max: Number(process.env.RL_REPORT_MAX || 5),
    windowMs: Number(process.env.RL_REPORT_WINDOW_MS || 5 * 60 * 1000),
    failClosed: false,
  },
  admin: {
    max: Number(process.env.RL_ADMIN_MAX || 30),
    windowMs: Number(process.env.RL_ADMIN_WINDOW_MS || 60 * 1000),
    failClosed: true,
  },
};

// Periodically prune expired rate-limit entries to prevent memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of globalRateStore.entries()) {
    if (now > entry.resetAt) {
      globalRateStore.delete(key);
    }
  }
}, 60 * 1000).unref();

function getClientIdentity(req) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const userId =
    req.candidate?.id ||
    req.companyUser?.id ||
    req.superAdmin?.id ||
    req.user?.id ||
    null;
  return userId ? `${userId}:${ip}` : ip;
}

function sendRateLimitExceeded(res, retryAfterSec) {
  res.setHeader('Retry-After', String(retryAfterSec));
  return res.status(429).json({
    success: false,
    error: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests. Please try again later.',
    retry_after: retryAfterSec,
  });
}

async function incrementCounter(key, windowMs) {
  const now = Date.now();
  const redis = getRedisClient();
  if (redis && redis.status === 'ready') {
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.pexpire(key, windowMs);
      }
      const ttlMs = await redis.pttl(key);
      const resetAt = now + (ttlMs > 0 ? ttlMs : windowMs);
      return { count, resetAt };
    } catch {
      // Fallback to in-memory store
    }
  }

  const entry = globalRateStore.get(key);
  if (!entry || now > entry.resetAt) {
    const resetAt = now + windowMs;
    globalRateStore.set(key, { count: 1, resetAt });
    return { count: 1, resetAt };
  }
  entry.count += 1;
  return { count: entry.count, resetAt: entry.resetAt };
}

/**
 * Category-based rate limiter with Redis atomic counters + in-memory fallback.
 */
export function createCategoryRateLimit(category = 'general') {
  const policy = RATE_LIMIT_POLICIES[category] || RATE_LIMIT_POLICIES.general;
  return async (req, res, next) => {
    if (req.path === '/health/live' || req.path === '/health/ready') {
      return next();
    }
    const identity = getClientIdentity(req);
    const key = `rl:${category}:${identity}`;
    const { count, resetAt } = await incrementCounter(key, policy.windowMs);
    const remaining = Math.max(0, policy.max - count);
    const resetSec = Math.ceil(resetAt / 1000);

    res.setHeader('RateLimit-Limit', String(policy.max));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSec));

    if (count > policy.max) {
      const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
      return sendRateLimitExceeded(res, retryAfterSec);
    }
    return next();
  };
}

/**
 * Global API rate limiter for /api/* routes.
 * Default: 120 requests per 60 seconds per identity/IP.
 */
export function globalApiRateLimit(
  maxRequests = Number(process.env.API_RATE_LIMIT_MAX || 120),
  windowMs = Number(process.env.API_RATE_LIMIT_WINDOW_MS || 60 * 1000)
) {
  return async (req, res, next) => {
    if (req.path === '/health/live' || req.path === '/health/ready') {
      return next();
    }

    const identity = getClientIdentity(req);
    const key = `rl:global:${identity}`;
    const { count, resetAt } = await incrementCounter(key, windowMs);
    const remaining = Math.max(0, maxRequests - count);
    const resetSec = Math.ceil(resetAt / 1000);

    res.setHeader('RateLimit-Limit', String(maxRequests));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSec));

    if (count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
      return sendRateLimitExceeded(res, retryAfterSec);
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
