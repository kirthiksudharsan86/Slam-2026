import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { isAdminUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdminUser()) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center py-8">
      <AdminLoginForm />
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6e6179] hover:text-[#2b2135]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to slam book
      </Link>
    </main>
  );
}
