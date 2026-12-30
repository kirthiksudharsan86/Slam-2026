import Link from "next/link";
import { PenLine, ShieldCheck, Sparkles } from "lucide-react";
import { BookGallery } from "@/components/BookGallery";
import { CountdownGate } from "@/components/CountdownGate";
import { isAdminUser } from "@/lib/auth";
import { getRevealStatus } from "@/lib/reveal";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type {
  BookEntry,
  PromptRow,
  PublicReplyRow,
  ReplyRow,
} from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

function groupEntries(
  rows: Array<{
    id: string;
    submission_id: string;
    display_name: string;
    real_name?: string;
    is_anonymous: boolean;
    prompt_id: string | null;
    body: string | null;
    created_at: string;
  }>,
  promptMap: Map<string, string>,
  promptOrder: Map<string, number>
): BookEntry[] {
  const bySubmission = new Map<string, BookEntry>();

  for (const row of rows) {
    let entry = bySubmission.get(row.submission_id);
    if (!entry) {
      entry = {
        submissionId: row.submission_id,
        displayName: row.display_name,
        realName: row.real_name,
        isAnonymous: row.is_anonymous,
        createdAt: row.created_at,
        answers: [],
      };
      bySubmission.set(row.submission_id, entry);
    }

    if (row.body && row.body.trim().length > 0) {
      entry.answers.push({
        id: row.id,
        promptId: row.prompt_id,
        promptLabel: row.prompt_id
          ? (promptMap.get(row.prompt_id) ?? "Note")
          : "Note",
        body: row.body,
      });
    }
  }

  const list = Array.from(bySubmission.values());
  for (const entry of list) {
    entry.answers.sort((a, b) => {
      const pa = a.promptId ? (promptOrder.get(a.promptId) ?? 999) : 999;
      const pb = b.promptId ? (promptOrder.get(b.promptId) ?? 999) : 999;
      return pa - pb;
    });
  }

  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export default async function BookPage() {
  const serverNowMs = Date.now();
  const reveal = getRevealStatus(process.env.REVEAL_AT, serverNowMs);
  const admin = await isAdminUser();
  const canOpenBook = reveal.isRevealed || admin;

  if (!canOpenBook) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-8 sm:px-6 sm:py-12">
        <nav className="mb-10 flex items-center justify-between">
          <Link
            href="/"
            className="font-display bg-gradient-to-r from-[#ff4d8d] to-[#7c3aed] bg-clip-text text-xl font-extrabold text-transparent"
          >
            Slam Book 2026
          </Link>
          <Link
            href="/admin"
            className="text-xs font-bold text-[#8e7d99] hover:text-[#5b30a6]"
          >
            Admin
          </Link>
        </nav>

        <div className="flex flex-1 items-center justify-center">
          <CountdownGate
            revealAtMs={reveal.revealAtMs}
            revealAtIso={reveal.revealAtIso}
            serverNowMs={serverNowMs}
          />
        </div>
      </main>
    );
  }

  const isAdminPreview = admin;
  let entries: BookEntry[] = [];
  let loadError: string | null = null;

  try {
    const promptClient = isAdminPreview
      ? createSupabaseAdminClient()
      : createSupabasePublicClient();

    const { data: promptsData } = await promptClient
      .from("prompts")
      .select("id, label, position, active, created_at")
      .order("position", { ascending: true });

    const prompts = (promptsData ?? []) as PromptRow[];
    const promptMap = new Map<string, string>();
    const promptOrder = new Map<string, number>();
    prompts.forEach((p, idx) => {
      promptMap.set(p.id, p.label);
      promptOrder.set(p.id, p.position ?? idx);
    });

    if (isAdminPreview) {
      const adminClient = createSupabaseAdminClient();
      const { data: repliesData, error } = await adminClient
        .from("replies")
        .select(
          "id, submission_id, name, is_anonymous, prompt_id, body, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      const normalized = ((repliesData ?? []) as ReplyRow[]).map((r) => ({
        id: r.id,
        submission_id: r.submission_id,
        display_name: r.is_anonymous ? "Anonymous" : r.name,
        real_name: r.name,
        is_anonymous: r.is_anonymous,
        prompt_id: r.prompt_id,
        body: r.body,
        created_at: r.created_at,
      }));
      entries = groupEntries(normalized, promptMap, promptOrder);
    } else {
      const publicClient = createSupabasePublicClient();
      const { data: publicData, error } = await publicClient
        .from("public_replies")
        .select(
          "id, submission_id, display_name, is_anonymous, prompt_id, body, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      entries = groupEntries(
        (publicData ?? []) as PublicReplyRow[],
        promptMap,
        promptOrder
      );
    }
  } catch {
    loadError =
      "Could not load the slam book right now. Please check Supabase setup.";
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <nav className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="font-display bg-gradient-to-r from-[#ff4d8d] to-[#7c3aed] bg-clip-text text-xl font-extrabold text-transparent"
        >
          Slam Book 2026
        </Link>

        <div className="flex items-center gap-2">
          {isAdminPreview && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ebe0ff] px-3.5 py-1.5 text-xs font-bold text-[#5b30a6]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {reveal.isRevealed ? "Admin view" : "Admin preview (locked publicly)"}
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff6b9d] to-[#9b5de5] px-4 py-1.5 text-xs font-bold text-white shadow-sm sm:text-sm"
          >
            <PenLine className="h-3.5 w-3.5" />
            Add your page
          </Link>
        </div>
      </nav>

      <header className="mb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d0f4de] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#176b48]">
          <Sparkles className="h-3.5 w-3.5" />
          {entries.length} {entries.length === 1 ? "page" : "pages"} inside
        </span>
        <h1 className="font-display mt-3 bg-gradient-to-r from-[#ff4d8d] via-[#ff9f1c] to-[#7c3aed] bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
          The 2026 Keepsake
        </h1>
      </header>

      {loadError ? (
        <div className="paper-card rounded-3xl border-2 border-[#ffc9c9] bg-white/90 p-8 text-center text-sm font-semibold text-[#c92a2a]">
          {loadError}
        </div>
      ) : (
        <BookGallery entries={entries} isAdminView={isAdminPreview} />
      )}
    </main>
  );
}
