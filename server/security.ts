import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

/**
 * Strip ASCII control characters, angle brackets, and trim whitespace to guard against
 * stored/reflected markup and log injection. React also escapes output by default.
 */
export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validate phone numbers (Indian 10-digit mobile or optional +91 / 0 prefix).
 */
export function normalizePhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) return digits;
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    return digits.slice(1);
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  return null;
}

export function isValidEmail(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

/**
 * Validate base64 raster image magic bytes to ensure uploaded file content matches declared MIME type.
 */
function hasValidImageMagicBytes(mime: string, base64Data: string): boolean {
  try {
    const sample = Buffer.from(base64Data.slice(0, 64), 'base64');
    if (sample.length < 12) return false;
    if (mime === 'png') {
      return (
        sample[0] === 0x89 &&
        sample[1] === 0x50 &&
        sample[2] === 0x4e &&
        sample[3] === 0x47
      );
    }
    if (mime === 'jpeg' || mime === 'jpg') {
      return sample[0] === 0xff && sample[1] === 0xd8 && sample[2] === 0xff;
    }
    if (mime === 'webp') {
      return (
        sample.subarray(0, 4).toString('ascii') === 'RIFF' &&
        sample.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  } catch {
    return false;
  }
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.startsWith('127.') ||
    h.startsWith('10.') ||
    h.startsWith('192.168.') ||
    h.startsWith('169.254.') ||
    h.startsWith('fc') ||
    h.startsWith('fd') ||
    h.startsWith('fe80')
  ) {
    return true;
  }
  const match172 = h.match(/^172\.(\d+)\./);
  if (match172) {
    const octet = Number(match172[1]);
    if (octet >= 16 && octet <= 31) return true;
  }
  return false;
}

/**
 * Allow only relative local paths, public https URLs, or verified raster data URLs
 * (blocking javascript:, vbscript:, SVG data URLs, and private/loopback addresses).
 */
export function isSafeImageUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 4_200_000) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return true;
  }
  const dataMatch = trimmed.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (dataMatch) {
    return hasValidImageMagicBytes(dataMatch[1], dataMatch[2]);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (isBlockedHostname(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate password complexity for administrator setup.
 */
export function validateStrongPassword(password: unknown): { valid: boolean; reason?: string } {
  if (typeof password !== 'string') {
    return { valid: false, reason: 'Password is required.' };
  }
  if (password.length < 12) {
    return { valid: false, reason: 'Password must be at least 12 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, reason: 'Password must be 128 characters or fewer.' };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      reason: 'Include uppercase, lowercase, a number, and a special character.',
    };
  }
  return { valid: true };
}

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/**
 * Hash a password with Node's built-in scrypt (explicit cost parameters) and a 16-byte random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verify a password against a stored scrypt$salt$hash (or legacy salt:hash) using timing-safe comparison.
 */
export function verifyPasswordHash(password: string, storedHash: string): boolean {
  let salt = '';
  let keyHex = '';
  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    salt = parts[1];
    keyHex = parts[2];
  } else {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    salt = parts[0];
    keyHex = parts[1];
  }
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, keyBuf.length, SCRYPT_PARAMS);
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

/**
 * Timing-safe comparison for a plaintext secret (e.g. env ADMIN_PASSCODE).
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Decode Base32 (RFC 4648) for TOTP verification.
 */
function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = input.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

/**
 * Verify a 6-digit RFC 6238 TOTP code (±1 30-second window for clock drift).
 */
export function verifyTotpCode(secretBase32: string, code: unknown): boolean {
  if (typeof code !== 'string') return false;
  const cleanCode = code.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode)) return false;

  const key = base32Decode(secretBase32);
  if (key.length === 0) return false;

  const currentCounter = Math.floor(Date.now() / 1000 / 30);
  for (let offset = -1; offset <= 1; offset++) {
    const counter = currentCounter + offset;
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
    counterBuf.writeUInt32BE(counter >>> 0, 4);

    const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
    const dynOffset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[dynOffset] & 0x7f) << 24) |
      ((hmac[dynOffset + 1] & 0xff) << 16) |
      ((hmac[dynOffset + 2] & 0xff) << 8) |
      (hmac[dynOffset + 3] & 0xff);
    const otp = String(binary % 1_000_000).padStart(6, '0');
    if (timingSafeEqualStrings(otp, cleanCode)) return true;
  }
  return false;
}

/**
 * Extract a privacy-minimized client key for rate limiting (hashed so raw IPs are not stored).
 */
export function getClientRateLimitKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return crypto.createHash('sha256').update(rawIp).digest('hex').slice(0, 16);
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

/**
 * Lightweight in-memory sliding/fixed-window rate limiter.
 */
export function createRateLimiter(options: {
  windowMs: number;
  max: number;
  message: string;
}) {
  const buckets = new Map<string, RateLimitBucket>();

  // Periodically prune expired buckets
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 60_000));
  if (typeof cleanupInterval.unref === 'function') {
    cleanupInterval.unref();
  }

  return (req: Request, res: Response, next: NextFunction) => {
    const key = getClientRateLimitKey(req);
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: options.message,
        retryAfterSeconds: retryAfterSec,
      });
    }

    existing.count += 1;
    buckets.set(key, existing);
    return next();
  };
}

/**
 * Apply baseline HTTP security headers suitable for both preview iframe and standalone hosting.
 */
export function securityHeadersMiddleware(isProductionStandalone: boolean) {
  return (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'
    );

    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      (isProductionStandalone &&
        !((req.headers.host || '').startsWith('localhost') || (req.headers.host || '').startsWith('127.0.0.1')));

    if (isProductionStandalone && isHttps) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }

    if (isProductionStandalone) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }

    const frameAncestors = isProductionStandalone
      ? "'self'"
      : "'self' https://aistudio.google.com https://*.google.com";

    const cspDirectives = [
      "default-src 'self'",
      isProductionStandalone
        ? "script-src 'self' 'unsafe-inline'"
        : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "frame-src 'self' https://maps.google.com https://www.google.com",
      "connect-src 'self' https://*.supabase.co https://wa.me",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://wa.me",
      `frame-ancestors ${frameAncestors}`,
    ];

    res.setHeader('Content-Security-Policy', cspDirectives.join('; '));
    next();
  };
}

/**
 * Verify Origin header matches Host / X-Forwarded-Host on state-changing requests
 * (defense-in-depth CSRF check alongside Authorization: Bearer sessions).
 */
export function csrfOriginCheck(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const origin = req.headers.origin;
  if (!origin) {
    // Allow same-origin non-browser / curl requests only if explicit header is absent and no cookies used
    return next();
  }

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim().toLowerCase()
      : '';
    const directHost = (req.headers.host || '').toLowerCase();

    if (originHost === forwardedHost || originHost === directHost) {
      return next();
    }

    // Permit localhost aliases during local development
    const isLocalOrigin = originHost.startsWith('localhost:') || originHost.startsWith('127.0.0.1:');
    const isLocalHost = directHost.startsWith('localhost:') || directHost.startsWith('127.0.0.1:');
    if (isLocalOrigin && isLocalHost) {
      return next();
    }
  } catch {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }

  return res.status(403).json({ error: 'Cross-origin state-changing request rejected.' });
}
