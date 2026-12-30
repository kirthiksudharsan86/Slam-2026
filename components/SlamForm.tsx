"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, CheckCircle2, Send, Sparkles } from "lucide-react";
import { AutoGrowTextarea } from "@/components/AutoGrowTextarea";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { validateName } from "@/lib/validation";
import type { PromptRow } from "@/lib/supabase/types";

const PROMPT_ACCENTS = [
  "bg-[#ffe3ec] text-[#c2255c] border-[#ffc2d6]",
  "bg-[#fff3bf] text-[#9c6f00] border-[#ffe066]",
  "bg-[#d0f4de] text-[#176b48] border-[#9be8bd]",
  "bg-[#d8f3ff] text-[#0c6282] border-[#9ee0fc]",
  "bg-[#ebe0ff] text-[#5b30a6] border-[#d0bfff]",
];

interface SlamFormProps {
  prompts: PromptRow[];
  configError?: string | null;
}

export function SlamForm({ prompts, configError }: SlamFormProps) {
  const [name, setName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  function handleAnswerChange(promptId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [promptId]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    const check = validateName(name);
    if (!check.ok) {
      setNameError(check.error);
      return;
    }
    setNameError(null);
    setSubmitting(true);

    try {
      const payload = {
        name: check.trimmed,
        isAnonymous,
        answers: prompts.map((p) => ({
          promptId: p.id,
          body: answers[p.id] ?? "",
        })),
      };

      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        setSubmitError(
          body.error ?? "Something went wrong. Please try again."
        );
        return;
      }

      setSubmitted(true);
      setBurstKey((k) => k + 1);
    } catch {
      setSubmitError("Network error. Please check your connection and retry.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setName("");
    setIsAnonymous(false);
    setAnswers({});
    setNameError(null);
    setSubmitError(null);
    setSubmitted(false);
  }

  if (configError) {
    return (
      <div className="paper-card rounded-3xl border-2 border-[#f6d9d9] bg-white/90 p-6 text-center sm:p-8">
        <p className="font-display text-xl font-bold text-[#a61e4d]">
          Almost ready!
        </p>
        <p className="mt-2 text-sm text-[#6e6179]">{configError}</p>
      </div>
    );
  }

  return (
    <>
      {submitted && <ConfettiBurst key={burstKey} />}

      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.section
            key="success"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card relative overflow-hidden rounded-[2rem] border-2 border-[#ffd6e0] bg-white/95 p-8 text-center sm:p-12"
          >
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff8fab] via-[#ffd166] to-[#72efdd] text-white shadow-md">
              <CheckCircle2 className="h-9 w-9" strokeWidth={2.2} />
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#2b2135] sm:text-4xl">
              Thanks, your reply is in
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-[#6e6179]">
              Your page has been tucked safely into Keshin&apos;s 2026 slam book.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex w-full items-center justify-center rounded-full border-2 border-[#eadfce] bg-white px-6 py-3 text-sm font-semibold text-[#52435e] transition-colors hover:border-[#ff8fab] hover:text-[#2b2135] sm:w-auto"
              >
                Write another note
              </button>
            </div>
          </motion.section>
        ) : (
          <motion.form
            key="form"
            onSubmit={handleSubmit}
            noValidate
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card relative space-y-6 rounded-[2rem] border-2 border-[#f2e8da] bg-white/90 p-5 backdrop-blur-sm sm:space-y-7 sm:p-9"
          >
            <div
              aria-hidden="true"
              className="washi-tape pointer-events-none absolute -top-3 left-1/2 h-6 w-28 -translate-x-1/2 -rotate-2 rounded-sm bg-[#ffd6e0]/75"
            />

            {/* Name field */}
            <div className="space-y-2.5">
              <label
                htmlFor="slam-name"
                className="flex items-center gap-2 text-sm font-bold text-[#2b2135]"
              >
                Your name
                <span className="rounded-full bg-[#ffe3ec] px-2 py-0.5 text-[11px] font-bold text-[#c2255c]">
                  Required
                </span>
              </label>
              <input
                id="slam-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                disabled={submitting}
                value={name}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "slam-name-error" : undefined}
                placeholder="Type your name"
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError && e.target.value.trim().length > 0) {
                    setNameError(null);
                  }
                }}
                className={`w-full rounded-2xl border-2 bg-white px-4 py-3.5 text-base font-medium text-[#2b2135] placeholder:text-[#a698ad] shadow-sm outline-none transition-all duration-200 focus:ring-4 disabled:opacity-60 ${
                  nameError
                    ? "border-[#e03131] focus:border-[#e03131] focus:ring-[#e03131]/15"
                    : "border-[#eadfce] focus:border-[#9b5de5] focus:ring-[#9b5de5]/20"
                }`}
              />
              {nameError && (
                <p
                  id="slam-name-error"
                  role="alert"
                  className="text-sm font-semibold text-[#c92a2a]"
                >
                  {nameError}
                </p>
              )}

              <label
                htmlFor="slam-anonymous"
                className="inline-flex cursor-pointer select-none items-center gap-2.5 pt-1 text-sm font-medium text-[#52435e]"
              >
                <input
                  id="slam-anonymous"
                  name="isAnonymous"
                  type="checkbox"
                  checked={isAnonymous}
                  disabled={submitting}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-2 border-[#d4c4b0] accent-[#9b5de5] focus:ring-2 focus:ring-[#9b5de5]/30"
                />
                <span>Post anonymously</span>
              </label>
            </div>

            {prompts.length > 0 && (
              <div className="space-y-5 border-t-2 border-dashed border-[#efe5d8] pt-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8e7d99]">
                  <Sparkles className="h-3.5 w-3.5 text-[#ff9f1c]" />
                  <span>All questions below are optional</span>
                </div>

                {prompts.map((prompt, index) => {
                  const badgeClass =
                    PROMPT_ACCENTS[index % PROMPT_ACCENTS.length] ??
                    PROMPT_ACCENTS[0];
                  return (
                    <div key={prompt.id} className="space-y-2">
                      <label
                        htmlFor={`prompt-${prompt.id}`}
                        className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-[#2b2135]"
                      >
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold ${badgeClass}`}
                        >
                          {index + 1}
                        </span>
                        <span>{prompt.label}</span>
                      </label>
                      <AutoGrowTextarea
                        id={`prompt-${prompt.id}`}
                        name={`prompt-${prompt.id}`}
                        value={answers[prompt.id] ?? ""}
                        disabled={submitting}
                        placeholder="Yap a lot guys i would to read all......"
                        onChange={(val) => handleAnswerChange(prompt.id, val)}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="rounded-2xl border-2 border-[#ffc9c9] bg-[#fff5f5] px-4 py-3 text-sm font-semibold text-[#c92a2a]"
              >
                {submitError}
              </div>
            )}

            <div className="pt-2">
              <motion.button
                type="submit"
                disabled={submitting}
                whileHover={{ scale: submitting ? 1 : 1.015 }}
                whileTap={{ scale: submitting ? 1 : 0.985 }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff6b9d] via-[#ff9f1c] to-[#9b5de5] px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-[#ff6b9d]/25 transition-shadow hover:shadow-xl hover:shadow-[#9b5de5]/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#9b5de5]/35 disabled:cursor-not-allowed disabled:opacity-65"
              >
                <Send className="h-4.5 w-4.5" />
                {submitting ? "Sending your page..." : "Sign the slam book"}
              </motion.button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </>
  );
}
