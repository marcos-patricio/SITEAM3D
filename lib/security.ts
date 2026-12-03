/**
 * AM3D Security Hardening Utilities
 * Provides:
 * - In-Memory sliding-window rate limiting
 * - Strict input sanitization (Anti-XSS, Anti-Injection)
 * - Data Privacy Masking (LGPD: CPF, Email, Phone)
 * - Validation helpers
 */

// 1. Sliding Window In-Memory Rate Limiter
interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitMap = new Map<string, RateLimitRecord>();

// Clean up stale rate limit entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitMap.entries()) {
      // Remove timestamps older than 10 minutes
      record.timestamps = record.timestamps.filter(ts => now - ts < 600000);
      if (record.timestamps.length === 0) {
        rateLimitMap.delete(key);
      }
    }
  }, 300000);
}

/**
 * Checks if a key (e.g. `ip:endpoint`) has exceeded the allowed rate limit.
 * @param key Unique identifier (IP + Action)
 * @param maxRequests Maximum requests allowed within windowMs
 * @param windowMs Time window in milliseconds
 * @returns { allowed: boolean, remaining: number, resetMs: number }
 */
export function checkRateLimit(
  key: string,
  maxRequests: number = 20,
  windowMs: number = 60000
): { allowed: boolean; remaining: number; resetMs: number } {
  const now = Date.now();
  let record = rateLimitMap.get(key);

  if (!record) {
    record = { timestamps: [] };
    rateLimitMap.set(key, record);
  }

  // Filter timestamps within the current window
  record.timestamps = record.timestamps.filter(ts => now - ts < windowMs);

  if (record.timestamps.length >= maxRequests) {
    const oldest = record.timestamps[0];
    const resetMs = Math.max(0, windowMs - (now - oldest));
    return {
      allowed: false,
      remaining: 0,
      resetMs,
    };
  }

  record.timestamps.push(now);
  return {
    allowed: true,
    remaining: maxRequests - record.timestamps.length,
    resetMs: windowMs,
  };
}

// 2. Input Sanitization Helpers (Anti-XSS, Anti-Injection)

/**
 * Strips HTML tags, null bytes, and non-printable control characters.
 * Truncates to maxLen to prevent buffer/payload exhaustion.
 */
export function sanitizeInput(input: unknown, maxLen: number = 255): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\0/g, '') // Strip null bytes
    .replace(/<[^>]*>/g, '') // Strip HTML tags
    .replace(/[\x00-\x1F\x7F]/g, '') // Strip ASCII control characters
    .trim()
    .slice(0, maxLen);
}

/**
 * Sanitizes alphanumeric codes (such as coupons, slugs, codes).
 * Allows only letters, numbers, hyphens and underscores.
 */
export function sanitizeAlphaNumeric(input: unknown, maxLen: number = 40): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '') // Strip HTML tags first
    .toUpperCase()
    .replace(/[^A-Z0-9\-_]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Validates UUID v4 format to prevent invalid or SQL-injectable ID queries.
 */
export function isValidUUID(id: unknown): boolean {
  if (typeof id !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

// 3. Data Privacy Masking (LGPD Compliance)

/**
 * Masks CPF: 123.456.789-00 -> 123.***.***-00
 */
export function maskCPF(cpf: string | null | undefined): string {
  if (!cpf) return '';
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return cpf;
  return `${clean.slice(0, 3)}.***.***-${clean.slice(9, 11)}`;
}

/**
 * Masks Email: marcos.patricio@gmail.com -> m***@gmail.com
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email || !email.includes('@')) return '';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user[0]}***@${domain}`;
  return `${user.slice(0, 2)}***${user.slice(-1)}@${domain}`;
}

/**
 * Masks Phone: (47) 99123-4567 -> (47) 9****-**67
 */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 10) return phone;
  const ddd = clean.slice(0, 2);
  const end = clean.slice(-2);
  return `(${ddd}) 9****-**${end}`;
}

/**
 * Validates Email format and length
 */
export function isValidEmail(email: unknown): boolean {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 120;
}

/**
 * Validates Coupon request payload without external dependencies
 */
export function validateCouponPayload(body: any): { valid: boolean; code: string; cartTotal: number; error?: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, code: '', cartTotal: 0, error: 'Payload inválido.' };
  }
  const rawCode = typeof body.code === 'string' ? body.code.trim() : '';
  if (!rawCode || rawCode.length > 40) {
    return { valid: false, code: '', cartTotal: 0, error: 'Código de cupom inválido.' };
  }
  const cleanCode = sanitizeAlphaNumeric(rawCode);
  if (!cleanCode) {
    return { valid: false, code: '', cartTotal: 0, error: 'Código de cupom inválido.' };
  }
  const cartTotal = typeof body.cartTotal === 'number' && !isNaN(body.cartTotal) && body.cartTotal >= 0
    ? body.cartTotal
    : 0;
  return { valid: true, code: cleanCode, cartTotal };
}

/**
 * Validates Log Login request payload without external dependencies
 */
export function validateLogLoginPayload(body: any): { valid: boolean; email: string; success: boolean; clientIp?: string; error?: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, email: '', success: false, error: 'Invalid payload' };
  }
  if (!isValidEmail(body.email)) {
    return { valid: false, email: '', success: false, error: 'Invalid email' };
  }
  const success = Boolean(body.success);
  const clientIp = typeof body.clientIp === 'string' ? sanitizeInput(body.clientIp, 45) : undefined;
  return { valid: true, email: sanitizeInput(body.email, 120), success, clientIp };
}

/**
 * Extracts and sanitizes client IP from request headers.
 */
export function getClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip');
  const xRealIp = req.headers.get('x-real-ip');
  const xForwarded = req.headers.get('x-forwarded-for');
  
  const rawIp = cfIp || xRealIp || (xForwarded ? xForwarded.split(',')[0].trim() : '127.0.0.1');
  // Sanitize IP format (IPv4 or IPv6 safe characters only)
  return rawIp.replace(/[^0-9a-fA-F:\.]/g, '').slice(0, 45);
}
