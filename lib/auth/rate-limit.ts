import "server-only";

interface AttemptRecord {
  count: number;
  resetAt: number;
  lockedUntil: number;
}

const attempts = new Map<string, AttemptRecord>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 menit
const LOCK_MS = 15 * 60 * 1000; // 15 menit blokir sementara

function cleanupExpired(now: number) {
  if (attempts.size < 500) return;
  for (const [key, rec] of attempts.entries()) {
    if (now > rec.resetAt && now > rec.lockedUntil) {
      attempts.delete(key);
    }
  }
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  cleanupExpired(now);
  const rec = attempts.get(key);

  if (!rec) return { allowed: true };

  if (rec.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000),
    };
  }

  if (now > rec.resetAt) {
    attempts.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordFailedLogin(key: string): void {
  const now = Date.now();
  const existing = attempts.get(key);

  if (!existing || now > existing.resetAt) {
    attempts.set(key, {
      count: 1,
      resetAt: now + WINDOW_MS,
      lockedUntil: 0,
    });
    return;
  }

  const nextCount = existing.count + 1;
  attempts.set(key, {
    count: nextCount,
    resetAt: existing.resetAt,
    lockedUntil: nextCount >= MAX_ATTEMPTS ? now + LOCK_MS : 0,
  });
}

export function clearFailedLogins(key: string): void {
  attempts.delete(key);
}
