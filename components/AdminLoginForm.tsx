"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, LogIn } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message || "Invalid email or password.");
        return;
      }

      const verifyRes = await fetch("/api/admin/login-log", {
        method: "POST",
      });

      if (!verifyRes.ok) {
        const body = (await verifyRes.json().catch(() => ({}))) as {
          error?: string;
        };
        await supabase.auth.signOut();
        setError(
          body.error ?? "This account is not allowed to access the admin area."
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Could not sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="paper-card mx-auto w-full max-w-md space-y-5 rounded-[2rem] border-2 border-[#f2e8da] bg-white/95 p-6 sm:p-8"
    >
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff8fab] to-[#9b5de5] text-white shadow-md">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#2b2135]">
          Admin Login
        </h1>
        <p className="mt-1 text-sm text-[#6e6179]">
          Sign in with Keshin&apos;s admin account
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="admin-email"
          className="block text-sm font-bold text-[#2b2135]"
        >
          Email
        </label>
        <input
          id="admin-email"
          type="email"
          autoComplete="email"
          required
          disabled={loading}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@example.com"
          className="w-full rounded-2xl border-2 border-[#eadfce] bg-white px-4 py-3 text-sm font-medium outline-none transition-all focus:border-[#9b5de5] focus:ring-4 focus:ring-[#9b5de5]/20"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="admin-password"
          className="block text-sm font-bold text-[#2b2135]"
        >
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          disabled={loading}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full rounded-2xl border-2 border-[#eadfce] bg-white px-4 py-3 text-sm font-medium outline-none transition-all focus:border-[#9b5de5] focus:ring-4 focus:ring-[#9b5de5]/20"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[#ffc9c9] bg-[#fff5f5] px-3.5 py-2.5 text-sm font-semibold text-[#c92a2a]"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff6b9d] to-[#9b5de5] px-5 py-3.5 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-65"
      >
        <LogIn className="h-4 w-4" />
        {loading ? "Signing in..." : "Sign in"}
      </button>
    </motion.form>
  );
}
