import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || '';

let redisClient = null;
let redisReady = false;

export function getRedisClient() {
  if (!REDIS_URL) return null;
  if (!redisClient) {
    redisClient = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 200, 2000);
      },
    });
    redisClient.on('ready', () => {
      redisReady = true;
    });
    redisClient.on('error', () => {
      redisReady = false;
    });
    redisClient.on('close', () => {
      redisReady = false;
    });
  }
  return redisClient;
}

export async function initRedis() {
  const client = getRedisClient();
  if (!client) return { connected: false, reason: 'REDIS_URL not set; using in-memory fallback.' };
  try {
    if (client.status === 'wait') {
      await client.connect();
    }
    await client.ping();
    redisReady = true;
    return { connected: true };
  } catch (err) {
    redisReady = false;
    return { connected: false, reason: err.message };
  }
}

export async function checkRedisHealth() {
  const client = getRedisClient();
  if (!client || !redisReady) return { connected: false };
  try {
    const pong = await client.ping();
    return { connected: pong === 'PONG' };
  } catch {
    return { connected: false };
  }
}

export async function cacheGet(key) {
  const client = getRedisClient();
  if (!client || !redisReady) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  const client = getRedisClient();
  if (!client || !redisReady) return false;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch {
    return false;
  }
}

export async function cacheDel(key) {
  const client = getRedisClient();
  if (!client || !redisReady) return false;
  try {
    await client.del(key);
    return true;
  } catch {
    return false;
  }
}

export async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    redisReady = false;
  }
}
