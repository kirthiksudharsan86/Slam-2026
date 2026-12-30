"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, PenLine, Sparkles } from "lucide-react";
import { computeCountdown } from "@/lib/reveal";

interface CountdownGateProps {
  revealAtMs: number;
  revealAtIso: string;
  serverNowMs: number;
}

function FlipUnit({ value, label }: { value: number; label: string }) {
  const display = String(value).padStart(2, "0");
  return (
    <div className="flex flex-col items-center">
      <div className="paper-card relative flex h-20 w-18 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#f2e2ce] bg-white/95 sm:h-24 sm:w-24">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={display}
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -18, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="font-display bg-gradient-to-br from-[#ff4d8d] via-[#ff9f1c] to-[#7c3aed] bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl"
          >
            {display}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-2 text-[11px] font-bold uppercase tracking-widest text-[#8e7d99]">
        {label}
      </span>
    </div>
  );
}

export function CountdownGate({
  revealAtMs,
  revealAtIso,
  serverNowMs,
}: CountdownGateProps) {
  const [offsetMs] = useState(() => serverNowMs - Date.now());
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, revealAtMs - serverNowMs)
  );

  useEffect(() => {
    const tick = () => {
      const approxServerNow = Date.now() + offsetMs;
      const nextRemaining = Math.max(0, revealAtMs - approxServerNow);
      setRemainingMs(nextRemaining);
      if (nextRemaining === 0) {
        // Reload so the server verifies REVEAL_AT and fetches replies securely.
        window.location.reload();
      }
    };

    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [revealAtMs, offsetMs]);

  const parts = computeCountdown(remainingMs);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="paper-card mx-auto max-w-2xl rounded-[2.2rem] border-2 border-[#ffd6e0] bg-white/90 p-7 text-center backdrop-blur-sm sm:p-12"
    >
      <motion.div
        animate={{ rotate: [0, -6, 6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff8fab] via-[#ffd166] to-[#9b5de5] text-white shadow-lg"
      >
        <Lock className="h-8 w-8" />
      </motion.div>

      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#fff3bf] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#9c6f00]">
        <Sparkles className="h-3.5 w-3.5" />
        Sealed until reveal day
      </div>

      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#2b2135] sm:text-5xl">
        The Book Opens Soon
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6e6179] sm:text-base">
        Every note stays wrapped up until{" "}
        <span className="font-bold text-[#2b2135]">
          {new Date(revealAtIso).toLocaleString("en-IN", {
            dateStyle: "long",
            timeStyle: "short",
          })}
        </span>
        . You can still add your own page anytime!
      </p>

      <div
        aria-live="polite"
        className="mt-8 flex items-center justify-center gap-2.5 sm:gap-4"
      >
        <FlipUnit value={parts.days} label="Days" />
        <FlipUnit value={parts.hours} label="Hours" />
        <FlipUnit value={parts.minutes} label="Mins" />
        <FlipUnit value={parts.seconds} label="Secs" />
      </div>

      <div className="mt-9">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#ff6b9d] via-[#ff9f1c] to-[#9b5de5] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#ff6b9d]/25 transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <PenLine className="h-4 w-4" />
          Sign the slam book
        </Link>
      </div>
    </motion.section>
  );
}
