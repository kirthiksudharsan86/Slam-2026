import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { buildExportRows, serializeToCsv } from "@/lib/export";
import {
  getClientIp,
  getUserAgent,
  hashIp,
  logActivity,
} from "@/lib/logs/activity";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PromptRow, ReplyRow } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "json" ? "json" : "csv";

    const supabase = createSupabaseAdminClient();
    const [repliesRes, promptsRes] = await Promise.all([
      supabase
        .from("replies")
        .select(
          "id, submission_id, name, is_anonymous, prompt_id, body, created_at, ip_hash, user_agent"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("prompts")
        .select("id, label, position, active, created_at")
        .order("position", { ascending: true }),
    ]);

    if (repliesRes.error || promptsRes.error) {
      return NextResponse.json(
        { error: "Failed to fetch data for export." },
        { status: 500 }
      );
    }

    const exportRows = buildExportRows(
      (repliesRes.data ?? []) as ReplyRow[],
      (promptsRes.data ?? []) as PromptRow[]
    );

    await logActivity({
      event: "export",
      payload: {
        format,
        row_count: exportRows.length,
        admin_email: admin.email,
      },
      ipHash: hashIp(getClientIp(request.headers)),
      userAgent: getUserAgent(request.headers),
    });

    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      return new NextResponse(JSON.stringify(exportRows, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="slam-book-2026-${dateStamp}.json"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = serializeToCsv(exportRows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="slam-book-2026-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Admin export GET error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
