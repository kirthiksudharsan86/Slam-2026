"use client";

import { motion } from "framer-motion";
import { EyeOff, Sparkles } from "lucide-react";
import type { BookEntry } from "@/lib/supabase/types";

const CARD_THEMES = [
  {
    border: "border-[#ffc2d6]",
    tape: "bg-[#ffd6e0]/80",
    header: "from-[#ffe3ec] to-[#fff0f5]",
    badge: "text-[#c2255c]",
  },
  {
    border: "border-[#ffe066]",
    tape: "bg-[#fff3bf]/85",
    header: "from-[#fff3bf] to-[#fff9db]",
    badge: "text-[#9c6f00]",
  },
  {
    border: "border-[#9be8bd]",
    tape: "bg-[#d0f4de]/85",
    header: "from-[#d0f4de] to-[#e9fbf0]",
    badge: "text-[#176b48]",
  },
  {
    border: "border-[#9ee0fc]",
    tape: "bg-[#d8f3ff]/85",
    header: "from-[#d8f3ff] to-[#eefaff]",
    badge: "text-[#0c6282]",
  },
  {
    border: "border-[#d0bfff]",
    tape: "bg-[#ebe0ff]/85",
    header: "from-[#ebe0ff] to-[#f6f1ff]",
    badge: "text-[#5b30a6]",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
  },
};

interface BookGalleryProps {
  entries: BookEntry[];
  isAdminView: boolean;
}

export function BookGallery({ entries, isAdminView }: BookGalleryProps) {
  if (entries.length === 0) {
    return (
      <div className="paper-card rounded-[2rem] border-2 border-[#f2e8da] bg-white/90 p-10 text-center">
        <Sparkles className="mx-auto h-8 w-8 text-[#ff9f1c]" />
        <p className="mt-3 font-display text-2xl font-bold text-[#2b2135]">
          No pages yet
        </p>
        <p className="mt-1 text-sm text-[#6e6179]">
          Be the first to leave a note in Slam Book 2026.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="columns-1 gap-6 space-y-6 md:columns-2"
    >
      {entries.map((entry, idx) => {
        const theme = CARD_THEMES[idx % CARD_THEMES.length] ?? CARD_THEMES[0]!;
        const tiltClass = idx % 2 === 0 ? "-rotate-[0.4deg]" : "rotate-[0.4deg]";
        const showingRealNameForAnon =
          isAdminView && entry.isAnonymous && Boolean(entry.realName);

        return (
          <motion.article
            key={entry.submissionId}
            variants={cardVariants}
            whileHover={{ y: -4, rotate: 0 }}
            className={`paper-card relative break-inside-avoid rounded-[1.75rem] border-2 bg-white/95 p-5 transition-shadow hover:shadow-xl sm:p-6 ${theme.border} ${tiltClass}`}
          >
            <div
              aria-hidden="true"
              className={`washi-tape pointer-events-none absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-sm ${theme.tape}`}
            />

            <header
              className={`mb-4 rounded-2xl bg-gradient-to-r px-4 py-3 ${theme.header}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#2b2135]">
                  {showingRealNameForAnon ? entry.realName : entry.displayName}
                </h2>
                {entry.isAnonymous && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}
                  >
                    <EyeOff className="h-3 w-3" />
                    {isAdminView ? "Anon (hidden publicly)" : "Anonymous"}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-[#7d6d88]">
                {new Date(entry.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </header>

            {entry.answers.length === 0 ? (
              <p className="px-1 text-sm italic text-[#8e7d99]">
                Signed the book.
              </p>
            ) : (
              <dl className="space-y-3.5 px-1">
                {entry.answers.map((ans) => (
                  <div key={ans.id} className="space-y-1">
                    <dt
                      className={`text-xs font-extrabold uppercase tracking-wider ${theme.badge}`}
                    >
                      {ans.promptLabel}
                    </dt>
                    <dd className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#2b2135]">
                      {ans.body}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </motion.article>
        );
      })}
    </motion.div>
  );
}
