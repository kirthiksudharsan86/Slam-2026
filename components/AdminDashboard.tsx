"use client";

import { useMemo, useState } from "react";
import { Download, EyeOff, FileJson, Search, User } from "lucide-react";
import type { PromptRow, ReplyRow } from "@/lib/supabase/types";

interface AdminDashboardProps {
  replies: ReplyRow[];
  prompts: PromptRow[];
  revealAtIso: string;
  isRevealed: boolean;
}

interface DayBucket {
  date: string;
  submissions: number;
}

export function AdminDashboard({
  replies,
  prompts,
  revealAtIso,
  isRevealed,
}: AdminDashboardProps) {
  const [promptFilter, setPromptFilter] = useState<string>("all");
  const [anonFilter, setAnonFilter] = useState<"all" | "anonymous" | "named">(
    "all"
  );
  const [query, setQuery] = useState("");

  const promptMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of prompts) {
      map.set(p.id, p.label);
    }
    return map;
  }, [prompts]);

  const stats = useMemo(() => {
    const submissionIds = new Set<string>();
    const anonSubmissions = new Set<string>();
    const daySets = new Map<string, Set<string>>();

    for (const r of replies) {
      submissionIds.add(r.submission_id);
      if (r.is_anonymous) {
        anonSubmissions.add(r.submission_id);
      }
      const dayKey = r.created_at.slice(0, 10);
      const set = daySets.get(dayKey) ?? new Set<string>();
      set.add(r.submission_id);
      daySets.set(dayKey, set);
    }

    const perDay: DayBucket[] = Array.from(daySets.entries())
      .map(([date, set]) => ({ date, submissions: set.size }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const maxPerDay = Math.max(1, ...perDay.map((d) => d.submissions));

    return {
      totalSubmissions: submissionIds.size,
      totalRows: replies.length,
      anonymousCount: anonSubmissions.size,
      perDay,
      maxPerDay,
    };
  }, [replies]);

  const filteredReplies = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return replies.filter((r) => {
      if (promptFilter === "name_only" && r.prompt_id !== null) return false;
      if (
        promptFilter !== "all" &&
        promptFilter !== "name_only" &&
        r.prompt_id !== promptFilter
      ) {
        return false;
      }
      if (anonFilter === "anonymous" && !r.is_anonymous) return false;
      if (anonFilter === "named" && r.is_anonymous) return false;
      if (needle.length > 0) {
        const promptLabel = r.prompt_id
          ? (promptMap.get(r.prompt_id) ?? "")
          : "name only";
        const hay = `${r.name} ${r.body ?? ""} ${promptLabel}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [replies, promptFilter, anonFilter, query, promptMap]);

  return (
    <div className="space-y-6">
      {/* Header + Export */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#2b2135]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6e6179]">
            Public book is{" "}
            <span
              className={`font-bold ${isRevealed ? "text-[#176b48]" : "text-[#c2255c]"}`}
            >
              {isRevealed ? "open" : "locked"}
            </span>{" "}
            (reveal at{" "}
            {new Date(revealAtIso).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
            )
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/export?format=csv"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff6b9d] to-[#ff9f1c] px-4 py-2 text-xs font-bold text-white shadow-sm transition-transform hover:scale-[1.02] sm:text-sm"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
          <a
            href="/api/admin/export?format=json"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#eadfce] bg-white px-4 py-2 text-xs font-bold text-[#52435e] shadow-sm transition-colors hover:border-[#9b5de5] hover:text-[#2b2135] sm:text-sm"
          >
            <FileJson className="h-4 w-4" />
            Export JSON
          </a>
        </div>
      </div>

      {/* Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="paper-card rounded-3xl border-2 border-[#ffd6e0] bg-white/95 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8e7d99]">
            Total submissions
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-[#c2255c]">
            {stats.totalSubmissions}
          </p>
          <p className="mt-1 text-xs text-[#6e6179]">
            {stats.totalRows} total answer rows
          </p>
        </div>

        <div className="paper-card rounded-3xl border-2 border-[#d0bfff] bg-white/95 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8e7d99]">
            Anonymous posts
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-[#5b30a6]">
            {stats.anonymousCount}
          </p>
          <p className="mt-1 text-xs text-[#6e6179]">
            Real names shown below only
          </p>
        </div>

        <div className="paper-card rounded-3xl border-2 border-[#b2f2bb] bg-white/95 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8e7d99]">
            Named posts
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-[#176b48]">
            {Math.max(0, stats.totalSubmissions - stats.anonymousCount)}
          </p>
          <p className="mt-1 text-xs text-[#6e6179]">
            Visible by name on /book
          </p>
        </div>
      </section>

      {/* Replies per day */}
      <section className="paper-card rounded-3xl border-2 border-[#f2e8da] bg-white/95 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#2b2135]">
          Submissions per day
        </h2>
        {stats.perDay.length === 0 ? (
          <p className="mt-3 text-sm text-[#6e6179]">
            No submissions yet. Share the link to get started!
          </p>
        ) : (
          <div className="mt-4 flex items-end gap-2 overflow-x-auto pb-2">
            {stats.perDay.map((bucket) => {
              const pct = Math.max(
                10,
                Math.round((bucket.submissions / stats.maxPerDay) * 100)
              );
              return (
                <div
                  key={bucket.date}
                  className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
                >
                  <span className="text-xs font-bold text-[#5b30a6]">
                    {bucket.submissions}
                  </span>
                  <div className="flex h-28 w-full max-w-[44px] items-end rounded-xl bg-[#faf5ee] p-1">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full rounded-lg bg-gradient-to-t from-[#ff6b9d] via-[#ff9f1c] to-[#9b5de5] transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#8e7d99]">
                    {bucket.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Filters & search */}
      <section className="paper-card rounded-3xl border-2 border-[#f2e8da] bg-white/95 p-5 sm:p-6">
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e7d99]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or answer..."
              className="w-full rounded-2xl border-2 border-[#eadfce] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#9b5de5] focus:ring-4 focus:ring-[#9b5de5]/15"
            />
          </div>

          <select
            value={promptFilter}
            onChange={(e) => setPromptFilter(e.target.value)}
            aria-label="Filter by prompt"
            className="w-full rounded-2xl border-2 border-[#eadfce] bg-white px-4 py-2.5 text-sm font-medium text-[#2b2135] outline-none focus:border-[#9b5de5]"
          >
            <option value="all">All prompts</option>
            <option value="name_only">Name only</option>
            {prompts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
                {p.active ? "" : " (inactive)"}
              </option>
            ))}
          </select>

          <select
            value={anonFilter}
            onChange={(e) =>
              setAnonFilter(e.target.value as "all" | "anonymous" | "named")
            }
            aria-label="Filter by anonymity"
            className="w-full rounded-2xl border-2 border-[#eadfce] bg-white px-4 py-2.5 text-sm font-medium text-[#2b2135] outline-none focus:border-[#9b5de5]"
          >
            <option value="all">Anonymous &amp; named</option>
            <option value="anonymous">Anonymous only</option>
            <option value="named">Named only</option>
          </select>
        </div>

        <p className="mb-3 text-xs font-semibold text-[#8e7d99]">
          Showing {filteredReplies.length} of {replies.length} entries
        </p>

        {filteredReplies.length === 0 ? (
          <p className="rounded-2xl bg-[#faf5ee] p-6 text-center text-sm text-[#6e6179]">
            No replies match your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#f2e8da] text-xs font-bold uppercase tracking-wider text-[#8e7d99]">
                  <th className="py-3 pr-4">Real Name</th>
                  <th className="py-3 pr-4">Flag</th>
                  <th className="py-3 pr-4">Prompt</th>
                  <th className="py-3 pr-4">Answer</th>
                  <th className="py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4ece2]">
                {filteredReplies.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-[#fffaf3]">
                    <td className="whitespace-nowrap py-3 pr-4 font-bold text-[#2b2135]">
                      {r.name}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      {r.is_anonymous ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ebe0ff] px-2.5 py-0.5 text-xs font-bold text-[#5b30a6]">
                          <EyeOff className="h-3 w-3" />
                          Anon
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#d0f4de] px-2.5 py-0.5 text-xs font-bold text-[#176b48]">
                          <User className="h-3 w-3" />
                          Named
                        </span>
                      )}
                    </td>
                    <td className="max-w-[200px] py-3 pr-4 text-xs font-semibold text-[#5c4f69]">
                      {r.prompt_id
                        ? (promptMap.get(r.prompt_id) ?? "Removed prompt")
                        : "(Name only)"}
                    </td>
                    <td className="max-w-[360px] whitespace-pre-wrap break-words py-3 pr-4 text-[#2b2135]">
                      {r.body && r.body.trim().length > 0 ? (
                        r.body
                      ) : (
                        <span className="italic text-[#a698ad]">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-3 text-xs text-[#8e7d99]">
                      {new Date(r.created_at).toLocaleString("en-IN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
