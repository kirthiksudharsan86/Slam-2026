import { PromptManager } from "@/components/PromptManager";
import { isAdminUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PromptRow } from "@/lib/supabase/types";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="paper-card rounded-3xl border-2 border-[#ffc9c9] bg-white/90 p-8 text-center text-sm font-semibold text-[#c92a2a]">
      {message}
    </div>
  );
}

export default async function AdminPromptsPage() {
  if (!(await isAdminUser())) {
    redirect("/admin/login");
  }

  let supabase;
  try {
    supabase = createSupabaseAdminClient();
  } catch (error) {
    console.error("Admin prompts Supabase client error:", error);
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

  let data;
  let error;
  try {
    ({ data, error } = await supabase
      .from("prompts")
      .select("id, label, position, active, created_at")
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }));
  } catch (queryError) {
    console.error("Admin prompts query error:", queryError);
    return (
      <ErrorCard message="Could not load this page. Check the server logs and your Supabase setup." />
    );
  }

  if (error) {
    console.error("Admin prompts Supabase query error:", error);
    return (
      <ErrorCard message="Could not load this page. Check the server logs and your Supabase setup." />
    );
  }

  return <PromptManager initialPrompts={(data ?? []) as PromptRow[]} />;
}
