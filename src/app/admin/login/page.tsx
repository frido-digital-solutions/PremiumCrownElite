import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getAdminSession } from "@/lib/services/admin-session";

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "Sign in to the Premium Crown Elite administration console.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getAdminSession();
  if (admin) redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5 py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        aria-hidden
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(148 163 184 / 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgb(148 163 184 / 0.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="relative w-full animate-fade-up rounded-panel bg-canvas p-6 shadow-panel sm:p-10">
        <AdminLoginForm />
      </div>
    </div>
  );
}
