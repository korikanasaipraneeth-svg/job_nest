import crypto from 'crypto';

/**
 * Attaches a unique correlation ID (X-Request-Id) to every request and response.
 */
export function requestIdMiddleware(req, res, next) {
  const incoming = req.headers['x-request-id'];
  const id = typeof incoming === 'string' && incoming.trim() ? incoming.trim().slice(0, 64) : crypto.randomUUID();
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}

/**
 * Structured request/response logger & payload size monitor.
 * Records method, path, status, durationMs, reqBytes, resBytes, and requestId.
 * Never logs Authorization headers, cookies, passwords, or request/response bodies.
 */
export function payloadMonitorMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  const reqBytes = Number(req.headers['content-length'] || 0);
  let resBytes = 0;

  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);

  res.write = (chunk, encoding, cb) => {
    if (chunk) {
      resBytes += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(String(chunk), encoding);
    }
    return origWrite(chunk, encoding, cb);
  };

  res.end = (chunk, encoding, cb) => {
    if (chunk) {
      resBytes += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(String(chunk), encoding);
    }
    return origEnd(chunk, encoding, cb);
  };

  res.on('finish', () => {
    if (req.path === '/api/health/live') return;
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const logEntry = {
      ts: new Date().toISOString(),
      level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl?.split('?')[0] || req.path,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      reqBytes,
      resBytes,
    };
    if (process.env.NODE_ENV !== 'test') {
      console.log(JSON.stringify(logEntry));
    }
  });

  next();
}

/**
 * Enforces a safe per-request timeout so slow/hung requests do not exhaust workers.
 */
export function requestTimeoutMiddleware(timeoutMs = Number(process.env.REQUEST_TIMEOUT_MS || 30000)) {
  return (req, res, next) => {
    res.setTimeout(timeoutMs, () => {
      if (!res.headersSent) {
        res.status(504).json({ error: 'Request timeout. Please try again.' });
      }
    });
    next();
  };
}
