"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  LayoutDashboard,
  ListChecks,
  LogOut,
  ScrollText,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/prompts", label: "Prompts", icon: ListChecks },
  { href: "/admin/logs", label: "Logs", icon: ScrollText },
  { href: "/book", label: "Book", icon: BookOpen },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setSignOutError("Sign-out failed. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="mb-6 rounded-3xl border-2 border-[#f2e8da] bg-white/90 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="font-display bg-gradient-to-r from-[#ff4d8d] to-[#7c3aed] bg-clip-text text-lg font-extrabold text-transparent"
          >
            Slam Admin
          </Link>
          <span className="hidden rounded-full bg-[#f4effa] px-2.5 py-0.5 text-xs font-medium text-[#6e6179] sm:inline">
            {email}
          </span>
        </div>

        {signOutError && (
          <p
            role="alert"
            className="mt-3 text-xs font-semibold text-[#c92a2a]"
          >
            {signOutError}
          </p>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#eadfce] bg-white px-3 py-1.5 text-xs font-bold text-[#52435e] transition-colors hover:border-[#ff8fab] hover:text-[#c2255c] disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>

      <nav className="mt-3 flex flex-wrap gap-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                isActive
                  ? "bg-gradient-to-r from-[#ff6b9d] to-[#9b5de5] text-white shadow-sm"
                  : "bg-[#faf5ee] text-[#52435e] hover:bg-[#f2e8da]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
