import { AdminDashboard } from "@/components/AdminDashboard";
import { isAdminUser } from "@/lib/auth";
import { getRevealStatus } from "@/lib/reveal";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PromptRow, ReplyRow } from "@/lib/supabase/types";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="paper-card rounded-3xl border-2 border-[#ffc9c9] bg-white/90 p-8 text-center text-sm font-semibold text-[#c92a2a]">
      {message}
    </div>
  );
}

export default async function AdminDashboardPage() {
  if (!(await isAdminUser())) {
    redirect("/admin/login");
  }

  let supabase;
  try {
    supabase = createSupabaseAdminClient();
  } catch (error) {
    console.error("Admin dashboard Supabase client error:", error);
    if (
      error instanceof Error &&
      error.message ===
        "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY."
    ) {
      return (
        <ErrorCard message="Server configuration is missing a Supabase key." />
      );
    }
    return (
      <ErrorCard message="Could not load this page. Check the server logs and your Supabase setup." />
    );
  }

  let repliesRes;
  let promptsRes;
  try {
    [repliesRes, promptsRes] = await Promise.all([
      supabase
        .from("replies")
        .select(
          "id, submission_id, name, is_anonymous, prompt_id, body, created_at, ip_hash, user_agent"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("prompts")
        .select("id, label, position, active, created_at")
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);
  } catch (error) {
    console.error("Admin dashboard query error:", error);
    return (
      <ErrorCard message="Could not load this page. Check the server logs and your Supabase setup." />
    );
  }

  const { data: repliesData, error: repliesError } = repliesRes;
  const { data: promptsData, error: promptsError } = promptsRes;

  if (repliesError || promptsError) {
    console.error(
      "Admin dashboard Supabase query error:",
      repliesError ?? promptsError
    );
    return (
      <ErrorCard message="Could not load this page. Check the server logs and your Supabase setup." />
    );
  }

  const reveal = getRevealStatus(process.env.REVEAL_AT);

  return (
    <AdminDashboard
      replies={(repliesData ?? []) as ReplyRow[]}
      prompts={(promptsData ?? []) as PromptRow[]}
      revealAtIso={reveal.revealAtIso}
      isRevealed={reveal.isRevealed}
    />
  );
}
