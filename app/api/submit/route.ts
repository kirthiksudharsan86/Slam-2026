import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  checkSubmissionRateLimit,
  getClientIp,
  getUserAgent,
  hashIp,
  logActivity,
  RATE_LIMIT_MAX_SUBMISSIONS,
  RATE_LIMIT_WINDOW_MINUTES,
} from "@/lib/logs/activity";
import { validateSubmissionPayload } from "@/lib/validation";

export async function POST(request: Request) {
  const rawIp = getClientIp(request.headers);
  const userAgent = getUserAgent(request.headers);
  let ipHash = "";
  try {
    ipHash = hashIp(rawIp);
  } catch (err) {
    console.error("Submit route error:", err);
    await logActivity({
      event: "submit_failed",
      payload: { reason: "unexpected_error" },
      ipHash: null,
      userAgent,
    });
    return NextResponse.json(
      { error: "Server error while saving your reply." },
      { status: 500 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    await logActivity({
      event: "submit_failed",
      payload: { reason: "invalid_json" },
      ipHash,
      userAgent,
    });
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const validation = validateSubmissionPayload(rawBody);
  if (!validation.ok || !validation.data) {
    await logActivity({
      event: "submit_failed",
      payload: { reason: "validation_error", message: validation.error },
      ipHash,
      userAgent,
    });
    return NextResponse.json(
      { error: validation.error ?? "Please enter your name." },
      { status: 400 }
    );
  }

  try {
    const rate = await checkSubmissionRateLimit(ipHash);
    if (!rate.allowed) {
      await logActivity({
        event: "submit_failed",
        payload: {
          reason: "rate_limited",
          recent_count: rate.count,
          window_minutes: RATE_LIMIT_WINDOW_MINUTES,
        },
        ipHash,
        userAgent,
      });
      return NextResponse.json(
        {
          error: `Too many submissions right now. Please wait a few minutes (limit: ${RATE_LIMIT_MAX_SUBMISSIONS} per ${RATE_LIMIT_WINDOW_MINUTES} min).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const supabase = createSupabaseAdminClient();
    const { name, isAnonymous, answers } = validation.data;

    // Validate submitted prompt IDs exist in DB so foreign keys never fail
    const { data: activePrompts, error: promptError } = await supabase
      .from("prompts")
      .select("id")
      .eq("active", true);

    if (promptError) {
      await logActivity({
        event: "submit_failed",
        payload: { reason: "prompt_lookup_error" },
        ipHash,
        userAgent,
      });
      return NextResponse.json(
        { error: "Could not save your reply right now." },
        { status: 500 }
      );
    }

    const validPromptIds = new Set(
      (activePrompts ?? []).map((p: { id: string }) => p.id)
    );
    const filteredAnswers = answers.filter((a) =>
      validPromptIds.has(a.promptId)
    );

    const submissionId = randomUUID();
    const rows: Array<{
      submission_id: string;
      name: string;
      is_anonymous: boolean;
      prompt_id: string | null;
      body: string | null;
      ip_hash: string;
      user_agent: string;
    }> =
      filteredAnswers.length > 0
        ? filteredAnswers.map((a) => ({
            submission_id: submissionId,
            name,
            is_anonymous: isAnonymous,
            prompt_id: a.promptId,
            body: a.body,
            ip_hash: ipHash,
            user_agent: userAgent,
          }))
        : [
            {
              submission_id: submissionId,
              name,
              is_anonymous: isAnonymous,
              prompt_id: null,
              body: null,
              ip_hash: ipHash,
              user_agent: userAgent,
            },
          ];

    const { error: insertError } = await supabase.from("replies").insert(rows);

    if (insertError) {
      await logActivity({
        event: "submit_failed",
        payload: { reason: "insert_error", code: insertError.code },
        ipHash,
        userAgent,
      });
      return NextResponse.json(
        { error: "Could not save your reply. Please try again." },
        { status: 500 }
      );
    }

    await logActivity({
      event: "reply_submitted",
      payload: {
        submission_id: submissionId,
        is_anonymous: isAnonymous,
        answer_count: filteredAnswers.length,
        name_only: filteredAnswers.length === 0,
      },
      ipHash,
      userAgent,
    });

    return NextResponse.json({ ok: true, submissionId }, { status: 201 });
  } catch (err) {
    console.error("Submit route error:", err);
    await logActivity({
      event: "submit_failed",
      payload: { reason: "unexpected_error" },
      ipHash,
      userAgent,
    });
    return NextResponse.json(
      { error: "Server error while saving your reply." },
      { status: 500 }
    );
  }
}
