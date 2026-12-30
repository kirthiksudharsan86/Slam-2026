import { NextResponse } from "next/server";
import { isAdminUser, isAllowedAdminEmail } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getClientIp,
  getUserAgent,
  hashIp,
  logActivity,
} from "@/lib/logs/activity";

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request.headers));
  const userAgent = getUserAgent(request.headers);

  try {
    await isAdminUser();

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      await logActivity({
        event: "admin_login_rejected",
        payload: { reason: "no_session" },
        ipHash,
        userAgent,
      });
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    if (!isAllowedAdminEmail(user.email)) {
      await supabase.auth.signOut();
      await logActivity({
        event: "admin_login_rejected",
        payload: { reason: "unauthorized_email", email: user.email },
        ipHash,
        userAgent,
      });
      return NextResponse.json(
        { error: "This account is not authorized as admin." },
        { status: 403 }
      );
    }

    await logActivity({
      event: "admin_login",
      payload: { email: user.email },
      ipHash,
      userAgent,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin login-log error:", err);
    return NextResponse.json(
      { error: "Could not verify admin session." },
      { status: 500 }
    );
  }
}
