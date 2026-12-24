import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { INITIAL_MENU_ITEMS, GALLERY_CATEGORIES } from '../src/data/restaurantData.ts';
import {
  sanitizeText,
  normalizePhone,
  isValidEmail,
  isSafeImageUrl,
  validateStrongPassword,
  hashPassword,
  verifyPasswordHash,
  timingSafeEqualStrings,
  verifyTotpCode,
  getClientRateLimitKey,
  createRateLimiter,
  csrfOriginCheck,
} from './security.ts';

interface AdminSession {
  tokenHash: string;
  role: 'owner';
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
}

interface ActivityLogEntry {
  id: string;
  timestamp: string;
  action: string;
  outcome: 'success' | 'blocked' | 'error';
  actorRole: string;
  summary: string;
}

interface StoredContactEnquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  enquiryType: string;
  message: string;
  createdAt: string;
}

interface ValidatedOrderRecord {
  orderRef: string;
  customerName: string;
  phone: string;
  items: Array<{ id: string; name: string; unitPrice: number; quantity: number; lineTotal: number }>;
  totalAmount: number;
  notes: string;
  createdAt: string;
}

// Build canonical server-side menu price map (prevents client-side price tampering)
const CANONICAL_PRICE_BY_ID = new Map<string, { name: string; price: number }>();
const CANONICAL_PRICE_BY_NAME = new Map<string, { id: string; name: string; price: number }>();

for (const item of INITIAL_MENU_ITEMS) {
  CANONICAL_PRICE_BY_ID.set(item.id, { name: item.name, price: item.price });
  CANONICAL_PRICE_BY_NAME.set(item.name.toLowerCase(), {
    id: item.id,
    name: item.name,
    price: item.price,
  });
  if (item.halfPrice) {
    CANONICAL_PRICE_BY_ID.set(`${item.id}-Half`, {
      name: `${item.name} (Half)`,
      price: item.halfPrice,
    });
    CANONICAL_PRICE_BY_ID.set(`${item.id}-Full`, {
      name: `${item.name} (Full)`,
      price: item.price,
    });
    CANONICAL_PRICE_BY_NAME.set(`${item.name} (half)`.toLowerCase(), {
      id: `${item.id}-Half`,
      name: `${item.name} (Half)`,
      price: item.halfPrice,
    });
    CANONICAL_PRICE_BY_NAME.set(`${item.name} (full)`.toLowerCase(), {
      id: `${item.id}-Full`,
      name: `${item.name} (Full)`,
      price: item.price,
    });
  }
}

// Aliases used by SignatureFood quick-add buttons
const ITEM_ID_ALIASES: Record<string, string> = {
  'tr-plain': 'tr-1',
  'tr-butter': 'tr-2',
  'naan-butter': 'tr-3',
  'naan-garlic': 'tr-4',
  'dk-half': 'dk-1-Half',
  'dk-full': 'dk-1-Full',
};

const VALID_GALLERY_CATEGORIES = new Set<string>(
  GALLERY_CATEGORIES.filter((c) => c !== 'All Photos')
);

const VALID_MENU_CATEGORIES = new Set<string>([
  'Thali',
  'Local Chicken & Duck',
  'Fish Specialties',
  'Indian Veg & Paneer',
  'Indian Non-Veg & Mutton',
  'Tandoori Roti & Dishes',
  'Biriyani & Rice',
  'Chinese & Noodles',
  'Snacks & Rolls',
  'Breakfast & Beverages',
]);

const VALID_ENQUIRY_TYPES = new Set<string>([
  'General Enquiry',
  'Table Booking',
  'Birthday / Event Booking',
  'Conference Hall Booking',
  'Feedback',
]);

// Server-side in-memory stores (zero plaintext passwords or raw customer IPs stored)
const SESSION_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours absolute lifetime
const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 minutes idle timeout
const ADMIN_SESSIONS = new Map<string, AdminSession>();
const ACTIVITY_LOGS: ActivityLogEntry[] = [];
interface CachedOrderResponse {
  ts: number;
  response: {
    success: true;
    orderRef: string;
    items: ValidatedOrderRecord['items'];
    totalAmount: number;
    priceAdjusted: boolean;
  };
}

const RECENT_ORDER_KEYS = new Map<string, CachedOrderResponse>();
const RECENT_CONTACT_KEYS = new Map<string, number>();
const CONTACT_ENQUIRIES: StoredContactEnquiry[] = [];
const ORDER_RECORDS: ValidatedOrderRecord[] = [];
const LOGIN_FAILURES = new Map<string, { count: number; lockedUntil: number; firstAttempt: number }>();

let claimedAdminPasswordHash: string | null = null;
let dynamicPriceOverrides = new Map<string, { name: string; price: number }>();

// Optional server-side signing secret (fallback generated in memory, never hardcoded)
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

function getServerSupabase() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch {
    return null;
  }
}

function hashToken(token: string): string {
  return crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(token).digest('hex');
}

function recordActivity(entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>) {
  ACTIVITY_LOGS.unshift({
    id: `act-${crypto.randomBytes(6).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (ACTIVITY_LOGS.length > 100) {
    ACTIVITY_LOGS.length = 100;
  }
}

function pruneExpiredState() {
  const now = Date.now();
  for (const [k, session] of ADMIN_SESSIONS.entries()) {
    if (session.expiresAt <= now || now - session.lastActiveAt > SESSION_IDLE_MS) {
      ADMIN_SESSIONS.delete(k);
    }
  }
  for (const [k, entry] of RECENT_ORDER_KEYS.entries()) {
    if (now - entry.ts > 5 * 60_000) RECENT_ORDER_KEYS.delete(k);
  }
  for (const [k, ts] of RECENT_CONTACT_KEYS.entries()) {
    if (now - ts > 10 * 60_000) RECENT_CONTACT_KEYS.delete(k);
  }
  for (const [k, fail] of LOGIN_FAILURES.entries()) {
    if (fail.lockedUntil <= now && now - fail.firstAttempt > 15 * 60_000) {
      LOGIN_FAILURES.delete(k);
    }
  }
}

const pruneTimer = setInterval(pruneExpiredState, 60_000);
if (typeof pruneTimer.unref === 'function') {
  pruneTimer.unref();
}

function resolveAuthenticatedAdmin(req: Request): AdminSession | null {
  pruneExpiredState();
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 32) return null;
  const key = hashToken(token);
  const session = ADMIN_SESSIONS.get(key);
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt <= now || now - session.lastActiveAt > SESSION_IDLE_MS) {
    ADMIN_SESSIONS.delete(key);
    return null;
  }
  session.lastActiveAt = now;
  return session;
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction) {
  const session = resolveAuthenticatedAdmin(req);
  if (!session || session.role !== 'owner') {
    recordActivity({
      action: 'AUTH_DENIED',
      outcome: 'blocked',
      actorRole: 'anonymous',
      summary: `Blocked unauthorized access to ${req.method} ${req.path}`,
    });
    return res.status(401).json({ error: 'Administrator sign-in required.' });
  }
  (req as Request & { adminSession?: AdminSession }).adminSession = session;
  return next();
}

function getEnvAdminPasscode(): string | null {
  const val = process.env.ADMIN_PASSCODE;
  return val && val.trim().length > 0 ? val.trim() : null;
}

function lookupCanonicalItem(rawId: string, rawName: string): { id: string; name: string; price: number } | null {
  const mappedId = ITEM_ID_ALIASES[rawId] || rawId;
  const override = dynamicPriceOverrides.get(mappedId);
  if (override) {
    return { id: mappedId, name: override.name, price: override.price };
  }
  const byId = CANONICAL_PRICE_BY_ID.get(mappedId);
  if (byId) {
    return { id: mappedId, name: byId.name, price: byId.price };
  }
  if (rawName) {
    const cleanName = rawName.trim().toLowerCase();
    const byName = CANONICAL_PRICE_BY_NAME.get(cleanName);
    if (byName) return byName;
  }
  return null;
}

async function lookupCanonicalItemWithDb(
  rawId: string,
  rawName: string
): Promise<{ id: string; name: string; price: number } | null> {
  const staticMatch = lookupCanonicalItem(rawId, rawName);
  if (staticMatch) return staticMatch;

  const sb = getServerSupabase();
  if (!sb) return null;

  try {
    const mappedId = ITEM_ID_ALIASES[rawId] || rawId;
    const isHalf = mappedId.endsWith('-Half');
    const isFull = mappedId.endsWith('-Full');
    const baseId = mappedId.replace(/-(?:Half|Full)$/, '');

    if (baseId) {
      const { data } = await sb
        .from('menu_items')
        .select('id, name, price, half_price')
        .eq('id', baseId)
        .maybeSingle();
      if (data && typeof data.price === 'number') {
        if (isHalf && typeof data.half_price === 'number') {
          return { id: mappedId, name: `${data.name} (Half)`, price: data.half_price };
        }
        return {
          id: mappedId,
          name: isFull ? `${data.name} (Full)` : String(data.name),
          price: data.price,
        };
      }
    }

    if (rawName) {
      const baseName = rawName.replace(/\s*\((?:Half|Full)\)\s*$/i, '').trim();
      const { data } = await sb
        .from('menu_items')
        .select('id, name, price, half_price')
        .ilike('name', baseName)
        .maybeSingle();
      if (data && typeof data.price === 'number') {
        if (/\(half\)$/i.test(rawName.trim()) && typeof data.half_price === 'number') {
          return { id: `${data.id}-Half`, name: `${data.name} (Half)`, price: data.half_price };
        }
        return {
          id: String(data.id),
          name: /\(full\)$/i.test(rawName.trim()) ? `${data.name} (Full)` : String(data.name),
          price: data.price,
        };
      }
    }
  } catch {
    // Ignore DB lookup errors and let caller decide
  }
  return null;
}

export function createApiRouter() {
  const router = express.Router();

  // Disable caching on all API endpoints
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Strict JSON payload size cap (gallery image uploads verify auth first and use a 5mb parser)
  const smallJsonParser = express.json({ limit: '100kb' });
  router.use((req, res, next) => {
    if (req.method === 'POST' && req.path === '/admin/gallery') {
      return next();
    }
    return smallJsonParser(req, res, next);
  });

  // Return clean 400 error on malformed JSON without leaking parser internals
  router.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Invalid request body format.' });
    }
    return next(err);
  });

  // CSRF origin verification for state-changing endpoints
  router.use(csrfOriginCheck);

  // Rate limiters
  const globalApiLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 120,
    message: 'Too many requests. Please wait a moment and try again.',
  });
  const orderLimiter = createRateLimiter({
    windowMs: 5 * 60_000,
    max: 15,
    message: 'Order request limit reached. Please call the kitchen directly for urgent orders.',
  });
  const contactLimiter = createRateLimiter({
    windowMs: 10 * 60_000,
    max: 6,
    message: 'Too many enquiries submitted recently. Please wait a few minutes or call us.',
  });
  const adminLoginLimiter = createRateLimiter({
    windowMs: 15 * 60_000,
    max: 10,
    message: 'Too many sign-in attempts. Please wait 15 minutes before trying again.',
  });

  router.use(globalApiLimiter);

  // Health probe (no internal stack/config details exposed)
  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // ── 1. SECURE ORDER VALIDATION & LOGGING ────────────────────────────────────
  router.post('/orders', orderLimiter, async (req, res) => {
    try {
      const body = req.body ?? {};
      const clientOrderId = sanitizeText(body.clientOrderId, 80);
      const rawItems = Array.isArray(body.items) ? body.items : [];
      const customerName = sanitizeText(body.customerName, 80) || 'Highway Guest';
      const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const phone = rawPhone ? normalizePhone(rawPhone) || 'WhatsApp Direct' : 'WhatsApp Direct';
      const notes = sanitizeText(body.notes, 300);

      if (rawItems.length === 0 || rawItems.length > 50) {
        return res.status(400).json({ error: 'Please add between 1 and 50 valid dishes to your order.' });
      }

      // Never accept card numbers, CVVs, or UPI PINs
      if (
        body.cardNumber ||
        body.cvv ||
        body.upiPin ||
        /\b(?:\d[ -]*?){13,19}\b/.test(notes)
      ) {
        return res.status(400).json({
          error: 'For your safety, please do not enter card numbers, CVVs, or UPI PINs.',
        });
      }

      // Idempotency: return existing validated order cleanly if customer taps again for the same cart
      const dedupKey = clientOrderId ? `${getClientRateLimitKey(req)}:${clientOrderId}` : '';
      if (dedupKey) {
        const existing = RECENT_ORDER_KEYS.get(dedupKey);
        if (existing) {
          return res.status(200).json({ ...existing.response, duplicate: true });
        }
      }

      // Recompute every item price & total strictly on the server
      const validatedItems: ValidatedOrderRecord['items'] = [];
      let totalAmount = 0;
      let priceAdjusted = false;

      for (const raw of rawItems) {
        const itemId = sanitizeText(raw?.id, 64);
        const itemName = sanitizeText(raw?.name, 120);
        const quantity = Number(raw?.quantity);
        const clientPrice = Number(raw?.price);

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
          return res.status(400).json({ error: 'Invalid dish quantity specified.' });
        }

        const canonical = await lookupCanonicalItemWithDb(itemId, itemName);
        if (!canonical) {
          return res.status(400).json({ error: `Unrecognized menu item: ${itemName || itemId}` });
        }

        if (Number.isFinite(clientPrice) && Math.abs(clientPrice - canonical.price) > 0.01) {
          priceAdjusted = true;
        }

        const lineTotal = canonical.price * quantity;
        totalAmount += lineTotal;
        validatedItems.push({
          id: canonical.id,
          name: canonical.name,
          unitPrice: canonical.price,
          quantity,
          lineTotal,
        });
      }

      const orderRef = `NHCD-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const record: ValidatedOrderRecord = {
        orderRef,
        customerName,
        phone,
        items: validatedItems,
        totalAmount,
        notes,
        createdAt: new Date().toISOString(),
      };

      ORDER_RECORDS.unshift(record);
      if (ORDER_RECORDS.length > 200) ORDER_RECORDS.length = 200;

      // Best-effort persistence to Supabase via server-side service role key
      const sb = getServerSupabase();
      if (sb) {
        try {
          await sb.from('orders').insert([
            {
              id: orderRef,
              customer_name: record.customerName,
              phone: record.phone,
              items: record.items,
              total_amount: record.totalAmount,
              notes: record.notes,
              status: 'received',
            },
          ]);
        } catch {
          // Do not block WhatsApp ordering if optional DB logging fails
        }
      }

      if (priceAdjusted) {
        recordActivity({
          action: 'ORDER_PRICE_CORRECTED',
          outcome: 'blocked',
          actorRole: 'customer',
          summary: `Server recalculated mismatched client price on order ${orderRef}`,
        });
      }

      const responsePayload: CachedOrderResponse['response'] = {
        success: true,
        orderRef,
        items: validatedItems,
        totalAmount,
        priceAdjusted,
      };

      if (dedupKey) {
        RECENT_ORDER_KEYS.set(dedupKey, { ts: Date.now(), response: responsePayload });
      }

      return res.status(201).json(responsePayload);
    } catch {
      return res.status(500).json({
        error: 'Unable to validate your order right now. Please place your order by phone or WhatsApp.',
      });
    }
  });

  // ── 2. PROTECTED CONTACT / ENQUIRY FORM ─────────────────────────────────────
  router.post('/contact', contactLimiter, async (req, res) => {
    try {
      const body = req.body ?? {};

      // Privacy-friendly honeypot anti-spam trap
      if (typeof body.website === 'string' && body.website.trim().length > 0) {
        // Silently return success so automated bots do not adapt
        return res.status(200).json({
          success: true,
          referenceId: `ENQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          message: 'Thank you! Your enquiry has been received.',
        });
      }

      // Minimum human interaction time check (blocks instant script submissions)
      const formLoadedAt = Number(body.formLoadedAt);
      if (Number.isFinite(formLoadedAt) && formLoadedAt > 0) {
        const elapsedMs = Date.now() - formLoadedAt;
        if (elapsedMs < 2000) {
          return res.status(400).json({
            error: 'Please take a moment to review your details before submitting.',
          });
        }
      }

      const name = sanitizeText(body.name, 80);
      const normalizedPhone = normalizePhone(body.phone);
      const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
      const enquiryType = sanitizeText(body.enquiryType, 60) || 'General Enquiry';
      const message = sanitizeText(body.message, 1000);

      if (name.length < 2) {
        return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      }
      if (!normalizedPhone && !rawEmail) {
        return res.status(400).json({ error: 'Please provide a valid phone number or email address.' });
      }
      if (body.phone && !normalizedPhone) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      }
      if (rawEmail && !isValidEmail(rawEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
      if (!VALID_ENQUIRY_TYPES.has(enquiryType)) {
        return res.status(400).json({ error: 'Please select a valid enquiry type.' });
      }
      if (message.length < 10) {
        return res.status(400).json({ error: 'Please enter a message of at least 10 characters.' });
      }

      // Reject accidental card/UPI PIN disclosures
      if (/\b(?:\d[ -]*?){13,19}\b/.test(message)) {
        return res.status(400).json({
          error: 'For your privacy, please do not include payment card numbers or PINs in your message.',
        });
      }

      // Duplicate submission protection
      const contentFingerprint = crypto
        .createHash('sha256')
        .update(`${getClientRateLimitKey(req)}|${name.toLowerCase()}|${message.toLowerCase()}`)
        .digest('hex');

      if (RECENT_CONTACT_KEYS.has(contentFingerprint)) {
        return res.status(409).json({
          error: 'We have already received this enquiry. Please wait before sending it again.',
        });
      }
      RECENT_CONTACT_KEYS.set(contentFingerprint, Date.now());

      const referenceId = `ENQ-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const enquiry: StoredContactEnquiry = {
        id: referenceId,
        name,
        phone: normalizedPhone || 'Not provided',
        email: rawEmail ? rawEmail.toLowerCase().slice(0, 254) : 'Not provided',
        enquiryType,
        message,
        createdAt: new Date().toISOString(),
      };

      CONTACT_ENQUIRIES.unshift(enquiry);
      if (CONTACT_ENQUIRIES.length > 200) CONTACT_ENQUIRIES.length = 200;

      // Persist securely to Supabase if service-role key is configured
      const sb = getServerSupabase();
      if (sb) {
        await sb.from('contact_enquiries').insert([
          {
            id: enquiry.id,
            name: enquiry.name,
            phone: enquiry.phone,
            email: enquiry.email,
            enquiry_type: enquiry.enquiryType,
            message: enquiry.message,
          },
        ]);
      }

      return res.status(201).json({
        success: true,
        referenceId,
        message: 'Thank you for reaching out. Our team will respond promptly.',
      });
    } catch {
      return res.status(500).json({
        error: 'Unable to submit your enquiry right now. Please call or WhatsApp us directly.',
      });
    }
  });

  // ── 3. ADMIN AUTHENTICATION & SESSION MANAGEMENT ────────────────────────────
  router.get('/admin/status', (_req, res) => {
    const envPasscode = getEnvAdminPasscode();
    const isClaimed = Boolean(claimedAdminPasswordHash);
    const totpEnabled = Boolean(process.env.ADMIN_TOTP_SECRET && process.env.ADMIN_TOTP_SECRET.trim());

    res.json({
      configured: Boolean(envPasscode || isClaimed),
      needsSetup: !envPasscode && !isClaimed,
      totpEnabled,
    });
  });

  // One-time first-run admin claim (only available when ADMIN_PASSCODE env var is unset)
  router.post('/admin/setup', adminLoginLimiter, (req, res) => {
    if (getEnvAdminPasscode()) {
      return res.status(403).json({
        error: 'Administrator password is already managed by server environment configuration.',
      });
    }
    if (claimedAdminPasswordHash) {
      return res.status(409).json({
        error: 'Administrator password has already been claimed.',
      });
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const check = validateStrongPassword(password);
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }

    claimedAdminPasswordHash = hashPassword(password);

    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    ADMIN_SESSIONS.set(hashToken(token), {
      tokenHash: hashToken(token),
      role: 'owner',
      createdAt: now,
      lastActiveAt: now,
      expiresAt: now + SESSION_DURATION_MS,
    });

    recordActivity({
      action: 'ADMIN_SETUP',
      outcome: 'success',
      actorRole: 'owner',
      summary: 'One-time owner password initialized using scrypt hashing',
    });

    return res.status(201).json({
      success: true,
      token,
      role: 'owner',
      expiresAt: new Date(now + SESSION_DURATION_MS).toISOString(),
    });
  });

  router.post('/admin/login', adminLoginLimiter, (req, res) => {
    const clientKey = getClientRateLimitKey(req);
    const now = Date.now();
    const failure = LOGIN_FAILURES.get(clientKey);
    if (failure && failure.lockedUntil > now) {
      const waitMin = Math.ceil((failure.lockedUntil - now) / 60_000);
      return res.status(429).json({
        error: `Account sign-in temporarily locked due to repeated failed attempts. Try again in ${waitMin} minute(s).`,
      });
    }

    const envPasscode = getEnvAdminPasscode();
    if (!envPasscode && !claimedAdminPasswordHash) {
      return res.status(409).json({
        error: 'Administrator password has not been configured yet. Complete first-run setup.',
        needsSetup: true,
      });
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const totpCode = req.body?.totpCode;

    let validPassword = false;
    if (envPasscode) {
      // Env secret always takes precedence over any claimed fallback hash
      validPassword = timingSafeEqualStrings(password, envPasscode);
    } else if (claimedAdminPasswordHash) {
      validPassword = verifyPasswordHash(password, claimedAdminPasswordHash);
    }

    const totpSecret = process.env.ADMIN_TOTP_SECRET?.trim();
    const validTotp = totpSecret ? verifyTotpCode(totpSecret, totpCode) : true;

    if (!validPassword || !validTotp) {
      const prev = LOGIN_FAILURES.get(clientKey);
      const count = prev && now - prev.firstAttempt < 15 * 60_000 ? prev.count + 1 : 1;
      const firstAttempt = prev && now - prev.firstAttempt < 15 * 60_000 ? prev.firstAttempt : now;
      const lockedUntil = count >= 5 ? now + 15 * 60_000 : 0;
      LOGIN_FAILURES.set(clientKey, { count, firstAttempt, lockedUntil });

      recordActivity({
        action: 'ADMIN_LOGIN_FAILED',
        outcome: 'blocked',
        actorRole: 'anonymous',
        summary: !validPassword
          ? 'Failed administrator password attempt'
          : 'Failed administrator 2FA code attempt',
      });

      return res.status(401).json({
        error: !validPassword
          ? 'Invalid administrator credentials.'
          : 'Invalid two-factor authentication code.',
      });
    }

    LOGIN_FAILURES.delete(clientKey);
    const token = crypto.randomBytes(32).toString('hex');
    ADMIN_SESSIONS.set(hashToken(token), {
      tokenHash: hashToken(token),
      role: 'owner',
      createdAt: now,
      lastActiveAt: now,
      expiresAt: now + SESSION_DURATION_MS,
    });

    recordActivity({
      action: 'ADMIN_LOGIN_SUCCESS',
      outcome: 'success',
      actorRole: 'owner',
      summary: totpSecret
        ? 'Owner signed in with password and 2FA verification'
        : 'Owner signed in with password verification',
    });

    return res.json({
      success: true,
      token,
      role: 'owner',
      expiresAt: new Date(now + SESSION_DURATION_MS).toISOString(),
    });
  });

  router.post('/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) {
        ADMIN_SESSIONS.delete(hashToken(token));
      }
    }
    recordActivity({
      action: 'ADMIN_LOGOUT',
      outcome: 'success',
      actorRole: 'owner',
      summary: 'Owner session ended and token revoked',
    });
    res.json({ success: true });
  });

  router.get('/admin/me', requireOwnerAuth, (req, res) => {
    const session = (req as Request & { adminSession?: AdminSession }).adminSession!;
    res.json({
      authenticated: true,
      role: session.role,
      expiresAt: new Date(session.expiresAt).toISOString(),
      supabaseConfigured: Boolean(getServerSupabase()),
    });
  });

  router.get('/admin/activity', requireOwnerAuth, (_req, res) => {
    res.json({
      logs: ACTIVITY_LOGS.slice(0, 50),
      enquiriesCount: CONTACT_ENQUIRIES.length,
      recentOrdersCount: ORDER_RECORDS.length,
    });
  });

  router.get('/admin/enquiries', requireOwnerAuth, (_req, res) => {
    res.json({ enquiries: CONTACT_ENQUIRIES.slice(0, 50) });
  });

  // ── 4. PROTECTED ADMIN DATA MUTATIONS ───────────────────────────────────────
  router.post(
    '/admin/gallery',
    requireOwnerAuth,
    express.json({ limit: '5mb' }),
    async (req, res) => {
      const sb = getServerSupabase();
      if (!sb) {
        return res.status(503).json({
          error: 'Database write access is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server settings.',
        });
      }

      const title = sanitizeText(req.body?.title, 100);
      const category = sanitizeText(req.body?.category, 60);
      const caption = sanitizeText(req.body?.caption, 300);
      const aspect = sanitizeText(req.body?.aspect, 16) || 'wide';
      const image = typeof req.body?.image === 'string' ? req.body.image.trim() : '';

      if (!title || !VALID_GALLERY_CATEGORIES.has(category) || !isSafeImageUrl(image)) {
        return res.status(400).json({ error: 'Invalid photo title, category, or image format.' });
      }

      const payload = {
        id: `photo-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        title,
        category,
        image,
        caption,
        aspect: ['arch', 'oval', 'tall', 'wide', 'square'].includes(aspect) ? aspect : 'wide',
        is_real_photo: Boolean(req.body?.isRealPhoto ?? true),
      };

      const { data, error } = await sb.from('gallery').insert([payload]).select().single();
      if (error) {
        recordActivity({
          action: 'GALLERY_ADD',
          outcome: 'error',
          actorRole: 'owner',
          summary: 'Failed to add gallery photo to database',
        });
        return res.status(500).json({ error: 'Could not save the photo right now.' });
      }

      recordActivity({
        action: 'GALLERY_ADD',
        outcome: 'success',
        actorRole: 'owner',
        summary: `Added gallery photo "${title}" (${category})`,
      });

      return res.status(201).json({ success: true, item: data });
    }
  );

  router.delete('/admin/gallery/:id', requireOwnerAuth, async (req, res) => {
    const sb = getServerSupabase();
    if (!sb) {
      return res.status(503).json({
        error: 'Database write access is not configured on the server.',
      });
    }
    const id = sanitizeText(req.params.id, 80);
    if (!id) return res.status(400).json({ error: 'Invalid photo identifier.' });

    const { error } = await sb.from('gallery').delete().eq('id', id);
    if (error) {
      return res.status(500).json({ error: 'Could not delete the photo right now.' });
    }

    recordActivity({
      action: 'GALLERY_DELETE',
      outcome: 'success',
      actorRole: 'owner',
      summary: `Deleted gallery photo ${id}`,
    });

    return res.json({ success: true });
  });

  router.post('/admin/menu', requireOwnerAuth, async (req, res) => {
    const name = sanitizeText(req.body?.name, 100);
    const category = sanitizeText(req.body?.category, 60);
    const description = sanitizeText(req.body?.description, 250);
    const price = Number(req.body?.price);
    const halfPrice = req.body?.halfPrice ? Number(req.body.halfPrice) : undefined;
    const isVeg = Boolean(req.body?.isVeg);

    if (
      !name ||
      !VALID_MENU_CATEGORIES.has(category) ||
      !Number.isFinite(price) ||
      price < 1 ||
      price > 50_000
    ) {
      return res.status(400).json({ error: 'Please provide a valid dish name, category, and price.' });
    }
    if (halfPrice !== undefined && (!Number.isFinite(halfPrice) || halfPrice < 1 || halfPrice > price)) {
      return res.status(400).json({ error: 'Half price must be less than or equal to full price.' });
    }

    const sb = getServerSupabase();
    if (!sb) {
      return res.status(503).json({
        error: 'Database write access is not configured on the server.',
      });
    }

    const newId = `dish-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const { error } = await sb.from('menu_items').insert([
      {
        id: newId,
        name,
        category,
        description,
        price,
        half_price: halfPrice ?? null,
        is_veg: isVeg,
        is_signature: false,
      },
    ]);

    if (error) {
      return res.status(500).json({ error: 'Could not save the menu item right now.' });
    }

    dynamicPriceOverrides.set(newId, { name, price });
    if (halfPrice) dynamicPriceOverrides.set(`${newId}-Half`, { name: `${name} (Half)`, price: halfPrice });

    recordActivity({
      action: 'MENU_ADD',
      outcome: 'success',
      actorRole: 'owner',
      summary: `Added dish "${name}" (₹${price})`,
    });

    return res.status(201).json({ success: true, id: newId });
  });

  router.patch('/admin/menu/:id/price', requireOwnerAuth, async (req, res) => {
    const id = sanitizeText(req.params.id, 80);
    const price = Number(req.body?.price);
    const halfPrice = req.body?.halfPrice !== undefined && req.body?.halfPrice !== null
      ? Number(req.body.halfPrice)
      : null;

    if (!id || !Number.isFinite(price) || price < 1 || price > 50_000) {
      return res.status(400).json({ error: 'Please provide a valid menu item ID and price.' });
    }
    if (halfPrice !== null && (!Number.isFinite(halfPrice) || halfPrice < 1 || halfPrice > price)) {
      return res.status(400).json({ error: 'Half price must be less than or equal to full price.' });
    }

    const sb = getServerSupabase();
    if (!sb) {
      return res.status(503).json({
        error: 'Database write access is not configured on the server.',
      });
    }

    const { error } = await sb
      .from('menu_items')
      .update({ price, half_price: halfPrice })
      .eq('id', id);

    if (error) {
      return res.status(500).json({ error: 'Could not update the price right now.' });
    }

    const existing = CANONICAL_PRICE_BY_ID.get(id);
    if (existing) {
      dynamicPriceOverrides.set(id, { name: existing.name, price });
      if (halfPrice !== null) {
        dynamicPriceOverrides.set(`${id}-Half`, {
          name: `${existing.name} (Half)`,
          price: halfPrice,
        });
      }
    }

    recordActivity({
      action: 'MENU_PRICE_UPDATE',
      outcome: 'success',
      actorRole: 'owner',
      summary: `Updated price for item ${id} to ₹${price}`,
    });

    return res.json({ success: true });
  });

  // Catch-all 404 for unknown API paths (no HTML or stack trace leaked)
  router.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return router;
}
