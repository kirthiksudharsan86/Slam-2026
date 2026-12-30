import { Sparkles } from "lucide-react";
import { SlamForm } from "@/components/SlamForm";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type { PromptRow } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

async function loadActivePrompts(): Promise<{
  prompts: PromptRow[];
  configError: string | null;
}> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      prompts: [],
      configError:
        "Supabase environment variables are not configured yet. Follow the README setup steps to connect your project.",
    };
  }

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("prompts")
      .select("id, label, position, active, created_at")
      .eq("active", true)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      return {
        prompts: [],
        configError:
          "Could not load prompts from Supabase. Make sure the SQL migration has been applied.",
      };
    }

    return {
      prompts: (data ?? []) as PromptRow[],
      configError: null,
    };
  } catch {
    return {
      prompts: [],
      configError: "Unable to connect to the database right now.",
    };
  }
}

export default async function HomePage() {
  const { prompts, configError } = await loadActivePrompts();

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      {/* Decorative pastel stickers */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-60px] top-20 h-44 w-44 rounded-full bg-[#ffd6e0]/55 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-[-50px] top-36 h-52 w-52 rounded-full bg-[#a8e6cf]/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-10 left-1/4 h-48 w-48 rounded-full bg-[#dcd0ff]/45 blur-3xl"
      />

      {/* Colorful animated hero */}
      <header className="relative mb-8 text-center sm:mb-10">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#ffe3ec] via-[#fff3bf] to-[#d8f3ff] px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-[#5b30a6] shadow-sm">
          <span> Keshin&apos;s 2026 Slam Book</span>
        </div>

        <h1 className="font-display bg-gradient-to-r from-[#ff4d8d] via-[#ff9f1c] to-[#7c3aed] bg-clip-text text-5xl font-extrabold leading-[1.05] tracking-tight text-transparent sm:text-6xl md:text-7xl">
          Slam Book 2026
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#5c4f69] sm:text-lg">
          Drop your name, a favorite memory, or a note for 2027. No word limit,
          no rush — write whatever comes to mind.
        </p>
      </header>

      <SlamForm prompts={prompts} configError={configError} />

    </main>
  );
}
