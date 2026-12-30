import { NextResponse, type NextRequest } from "next/server";
import { isAdminUser } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const admin = await isAdminUser(request, (cookiesToSet) => {
    supabaseResponse = NextResponse.next({ request });
    for (const { name, value, options } of cookiesToSet) {
      supabaseResponse.cookies.set(name, value, options);
    }
  });

  const pathname = request.nextUrl.pathname;
  const isProtectedAdminPage =
    pathname.startsWith("/admin") && pathname !== "/admin/login";

  if (isProtectedAdminPage) {
    if (!admin) {
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname === "/admin/login" && admin) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*", "/book"],
};
