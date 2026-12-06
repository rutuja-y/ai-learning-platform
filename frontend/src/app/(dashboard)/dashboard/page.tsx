"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/useAuth";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold text-gray-900">
            AI Learning Platform
          </span>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-gray-300 px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            You are signed in as <span className="font-medium">{user?.email}</span>
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase text-gray-400">User ID</dt>
              <dd className="mt-1 font-mono text-sm text-gray-800">{user?.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase text-gray-400">Account Status</dt>
              <dd className="mt-1 text-sm font-medium text-green-600">
                {user?.is_active ? "Active" : "Inactive"}
              </dd>
            </div>
          </dl>
        </div>
      </main>
    </div>
  );
}