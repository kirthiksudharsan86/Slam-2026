"use client";

import { useMemo, useState } from "react";
import type { ActivityLogRow } from "@/lib/supabase/types";

const EVENT_BADGE: Record<string, string> = {
  reply_submitted: "bg-[#d0f4de] text-[#176b48]",
  submit_failed: "bg-[#ffe3e3] text-[#c92a2a]",
  admin_login: "bg-[#d8f3ff] text-[#0c6282]",
  admin_login_rejected: "bg-[#ffe3e3] text-[#c92a2a]",
  export: "bg-[#fff3bf] text-[#9c6f00]",
  prompt_updated: "bg-[#ebe0ff] text-[#5b30a6]",
};

export function LogsTable({ logs }: { logs: ActivityLogRow[] }) {
  const [eventFilter, setEventFilter] = useState("all");

  const eventTypes = useMemo(() => {
    const set = new Set<string>();
    for (const log of logs) set.add(log.event);
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    if (eventFilter === "all") return logs;
    return logs.filter((l) => l.event === eventFilter);
  }, [logs, eventFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#2b2135]">
            Activity Logs
          </h1>
          <p className="mt-1 text-sm text-[#6e6179]">
            Read-only permanent log of submissions, failed attempts, logins, and
            exports.
          </p>
        </div>

        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          aria-label="Filter by event"
          className="rounded-2xl border-2 border-[#eadfce] bg-white px-4 py-2 text-sm font-medium text-[#2b2135] outline-none focus:border-[#9b5de5]"
        >
          <option value="all">All events ({logs.length})</option>
          {eventTypes.map((ev) => (
            <option key={ev} value={ev}>
              {ev}
            </option>
          ))}
        </select>
      </div>

      <div className="paper-card overflow-x-auto rounded-3xl border-2 border-[#f2e8da] bg-white/95 p-5 sm:p-6">
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6e6179]">
            No activity logs recorded yet.
          </p>
        ) : (
          <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-[#f2e8da] text-xs font-bold uppercase tracking-wider text-[#8e7d99]">
                <th className="py-3 pr-4">Timestamp</th>
                <th className="py-3 pr-4">Event</th>
                <th className="py-3 pr-4">IP Hash</th>
                <th className="py-3 pr-4">Details</th>
                <th className="py-3">User Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f4ece2]">
              {filtered.map((log) => (
                <tr key={log.id} className="align-top hover:bg-[#fffaf3]">
                  <td className="whitespace-nowrap py-3 pr-4 text-xs text-[#6e6179]">
                    {new Date(log.created_at).toLocaleString("en-IN", {
                      dateStyle: "short",
                      timeStyle: "medium",
                    })}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        EVENT_BADGE[log.event] ?? "bg-[#f2e8da] text-[#52435e]"
                      }`}
                    >
                      {log.event}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 font-mono text-xs text-[#52435e]">
                    {log.ip_hash ? `${log.ip_hash.slice(0, 14)}…` : "—"}
                  </td>
                  <td className="max-w-[260px] break-all py-3 pr-4 font-mono text-[11px] text-[#5c4f69]">
                    {log.payload ? JSON.stringify(log.payload) : "—"}
                  </td>
                  <td className="max-w-[260px] truncate py-3 text-xs text-[#8e7d99]">
                    {log.user_agent ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
