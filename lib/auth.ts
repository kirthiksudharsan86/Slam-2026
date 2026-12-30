import "server-only";
import { redirect } from "next/navigation";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AdminSessionUser {
  id: string;
  email: string;
}

interface MiddlewareCookie {
  name: string;
  value: string;
  options?: CookieOptions;
}

export function isAllowedAdminEmail(email: string | undefined | null): boolean {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured || !email) return false;
  return email.trim().toLowerCase() === configured;
}

export async function isAdminUser(
  request?: NextRequest,
  onSetAll?: (cookies: MiddlewareCookie[]) => void
): Promise<boolean> {
  try {
    let supabase;

    if (request) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !anonKey) {
        throw new Error(
          "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."
        );
      }

      supabase = createServerClient(url, anonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: MiddlewareCookie[]) {
            for (const { name, value } of cookiesToSet) {
              request.cookies.set(name, value);
            }
            onSetAll?.(cookiesToSet);
          },
        },
      });
    } else {
      supabase = await createSupabaseServerClient();
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (
      error &&
      (error.name === "AuthSessionMissingError" ||
        error.message.includes("Auth session missing"))
    ) {
      return false;
    }

    if (error) {
      console.error("isAdminUser auth error:", error);
      return false;
    }

    const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const email = user?.email?.trim().toLowerCase();
    return Boolean(configured && email && email === configured);
  } catch (error) {
    console.error("isAdminUser error:", error);
    return false;
  }
}

export async function getAdminUser(): Promise<AdminSessionUser | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) return null;
    if (!isAllowedAdminEmail(user.email)) return null;

    return {
      id: user.id,
      email: user.email,
    };
  } catch {
    return null;
  }
}

export async function requireAdminPage(): Promise<AdminSessionUser> {
  const admin = await getAdminUser();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}
