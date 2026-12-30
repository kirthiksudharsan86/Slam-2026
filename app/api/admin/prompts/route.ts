import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getClientIp,
  getUserAgent,
  hashIp,
  logActivity,
} from "@/lib/logs/activity";

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("prompts")
      .select("id, label, position, active, created_at")
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: "Failed to load prompts." },
        { status: 500 }
      );
    }

    return NextResponse.json({ prompts: data ?? [] });
  } catch (error) {
    console.error("Admin prompts GET error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      label?: unknown;
    } | null;
    const label = typeof body?.label === "string" ? body.label.trim() : "";
    if (label.length === 0) {
      return NextResponse.json(
        { error: "Prompt label cannot be empty." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const { data: existing } = await supabase
      .from("prompts")
      .select("position")
      .order("position", { ascending: false })
      .limit(1);

    const maxPos =
      existing && existing[0] && typeof existing[0].position === "number"
        ? existing[0].position
        : 0;

    const { data, error } = await supabase
      .from("prompts")
      .insert({ label, position: maxPos + 1, active: true })
      .select("id, label, position, active, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to create prompt." },
        { status: 500 }
      );
    }

    await logActivity({
      event: "prompt_updated",
      payload: { action: "create", prompt_id: data.id, label },
      ipHash: hashIp(getClientIp(request.headers)),
      userAgent: getUserAgent(request.headers),
    });

    return NextResponse.json({ prompt: data }, { status: 201 });
  } catch (error) {
    console.error("Admin prompts POST error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      id?: unknown;
      label?: unknown;
      active?: unknown;
    } | null;

    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json(
        { error: "Prompt id is required." },
        { status: 400 }
      );
    }

    const updates: { label?: string; active?: boolean } = {};
    if (typeof body?.label === "string") {
      const trimmed = body.label.trim();
      if (trimmed.length === 0) {
        return NextResponse.json(
          { error: "Prompt label cannot be empty." },
          { status: 400 }
        );
      }
      updates.label = trimmed;
    }
    if (typeof body?.active === "boolean") {
      updates.active = body.active;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No updates provided." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("prompts")
      .update(updates)
      .eq("id", id)
      .select("id, label, position, active, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to update prompt." },
        { status: 500 }
      );
    }

    await logActivity({
      event: "prompt_updated",
      payload: { action: "update", prompt_id: id, updates },
      ipHash: hashIp(getClientIp(request.headers)),
      userAgent: getUserAgent(request.headers),
    });

    return NextResponse.json({ prompt: data });
  } catch (error) {
    console.error("Admin prompts PATCH error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      orderedIds?: unknown;
    } | null;

    if (!Array.isArray(body?.orderedIds)) {
      return NextResponse.json(
        { error: "orderedIds array is required." },
        { status: 400 }
      );
    }

    const orderedIds = body.orderedIds.filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0
    );

    const supabase = createSupabaseAdminClient();
    const results = await Promise.all(
      orderedIds.map((id, idx) =>
        supabase
          .from("prompts")
          .update({ position: idx + 1 })
          .eq("id", id)
      )
    );

    for (const result of results) {
      if (result.error) {
        return NextResponse.json(
          { error: "Reorder failed" },
          { status: 500 }
        );
      }
    }

    await logActivity({
      event: "prompt_updated",
      payload: { action: "reorder", count: orderedIds.length },
      ipHash: hashIp(getClientIp(request.headers)),
      userAgent: getUserAgent(request.headers),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin prompts PUT error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
