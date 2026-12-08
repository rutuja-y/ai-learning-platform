"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/useAuth";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <span className="text-lg font-bold text-slate-900">
            AI Learning Platform
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        {/* Welcome Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.name ?? "Student"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            You are signed in as {user?.email}
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                User ID
              </p>
              <p className="mt-1 font-mono text-sm text-slate-800">
                {user?.id}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account Status
              </p>
              <p className="mt-1 text-sm font-semibold text-emerald-600">
                {user?.is_active ? "Active" : "Inactive"}
              </p>
            </div>
          </div>
        </div>

        {/* Learning Modules */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              AI Notes Generation
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Generate customized, structured study notes tailored to your
              difficulty level, length, and study purpose.
            </p>
          </div>
          <Link
            href="/notes/generate"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
          >
            Generate AI Notes →
          </Link>
        </div>
      </main>
    </div>
  );
}