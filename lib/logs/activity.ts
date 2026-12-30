import "server-only";
import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActivityEvent } from "@/lib/supabase/types";

export const RATE_LIMIT_MAX_SUBMISSIONS = 5;
export const RATE_LIMIT_WINDOW_MINUTES = 10;
let hasWarnedMissingSalt = false;

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length > 0) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length > 0) return realIp;

  return "unknown";
}

export function getUserAgent(headers: Headers): string {
  const ua = headers.get("user-agent")?.trim();
  return ua && ua.length > 0 ? ua.slice(0, 500) : "unknown";
}

export function hashIp(rawIp: string): string {
  const salt = process.env.IP_HASH_SALT?.trim();
  if (!salt) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("IP_HASH_SALT is required in production");
    }
    if (!hasWarnedMissingSalt) {
      console.warn(
        "IP_HASH_SALT is empty; using dev-only-change-me for development."
      );
      hasWarnedMissingSalt = true;
    }
    return createHash("sha256")
      .update(`dev-only-change-me:${rawIp}`)
      .digest("hex")
      .slice(0, 32);
  }
  return createHash("sha256")
    .update(`${salt}:${rawIp}`)
    .digest("hex")
    .slice(0, 32);
}

export async function logActivity(params: {
  event: ActivityEvent;
  payload?: Record<string, unknown>;
  ipHash: string | null;
  userAgent: string | null;
}): Promise<void> {
  try {
    const supabase = createSupabaseAdminClient();
    await supabase.from("activity_logs").insert({
      event: params.event,
      payload: params.payload ?? null,
      ip_hash: params.ipHash,
      user_agent: params.userAgent,
    });
  } catch (err) {
    console.error("Failed to record activity log:", err);
  }
}

export async function checkSubmissionRateLimit(ipHash: string): Promise<{
  allowed: boolean;
  count: number;
  retryAfterSeconds: number;
}> {
  const windowStart = new Date(
    Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000
  ).toISOString();

  const supabase = createSupabaseAdminClient();
  const { count, error } = await supabase
    .from("activity_logs")
    .select("id", { count: "exact", head: true })
    .eq("event", "reply_submitted")
    .eq("ip_hash", ipHash)
    .gte("created_at", windowStart);

  if (error) {
    console.error("Rate limit lookup error:", error);
    // Fail open only if lookup fails unexpectedly; never block legitimate classmates on transient read errors.
    return { allowed: true, count: 0, retryAfterSeconds: 0 };
  }

  const currentCount = count ?? 0;
  if (currentCount >= RATE_LIMIT_MAX_SUBMISSIONS) {
    return {
      allowed: false,
      count: currentCount,
      retryAfterSeconds: RATE_LIMIT_WINDOW_MINUTES * 60,
    };
  }

  return { allowed: true, count: currentCount, retryAfterSeconds: 0 };
}
