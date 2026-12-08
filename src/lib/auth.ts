import type { NextRequest } from "next/server";

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 15;
const requestLog = new Map<string, number[]>();

export function requiresDemoAccessCode(): boolean {
  return Boolean(process.env.DEMO_ACCESS_CODE?.trim());
}

export function verifyDemoAccessCode(
  req: NextRequest,
  bodyCode?: string
): boolean {
  const expected = process.env.DEMO_ACCESS_CODE?.trim();
  if (!expected) return true;
  const headerCode = req.headers.get("x-demo-code")?.trim();
  return headerCode === expected || bodyCode?.trim() === expected;
}

export function checkRateLimit(req: NextRequest): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  const now = Date.now();

  const timestamps = (requestLog.get(ip) || []).filter(
    (ts) => now - ts < WINDOW_MS
  );

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return { allowed: true };
}
