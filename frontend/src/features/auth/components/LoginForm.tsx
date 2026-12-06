"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "@/lib/api/client";

const DEMO_CREDENTIALS = {
  email: "demo@ailearning.com",
  password: "DemoUser123!",
};

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get("registered") === "true";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to log in. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setIsDemoLoading(true);
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);

    try {
      await login(DEMO_CREDENTIALS);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Demo login failed. Make sure the backend server is running.");
      }
    } finally {
      setIsDemoLoading(false);
    }
  };

  const isBusy = isSubmitting || isDemoLoading;

  return (
    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-indigo-100 bg-white/95 shadow-xl shadow-indigo-500/10 backdrop-blur-xl">
      {/* Top gradient accent bar */}
      <div className="h-2 w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500" />

      <div className="p-8">
        <div className="mb-6 text-center">
          <h2 className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-2xl font-extrabold text-transparent">
            Welcome back
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to access your learning workspace
          </p>
        </div>

        {/* Quick Demo Login Banner */}
        <div className="mb-6 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Reviewer / Guest Access
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Test the full app immediately without signing up.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isBusy}
              className="shrink-0 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDemoLoading ? "Entering..." : "Quick Demo Login"}
            </button>
          </div>
          <p className="mt-2.5 border-t border-indigo-100 pt-2 font-mono text-[11px] text-slate-500">
            ID: {DEMO_CREDENTIALS.email} &bull; Pass: {DEMO_CREDENTIALS.password}
          </p>
        </div>

        {justRegistered && !error && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
            Account created successfully! Please log in.
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-slate-700"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-slate-700"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/15 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-95 hover:shadow-indigo-500/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Logging in..." : "Log in to Workspace"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-indigo-600 transition hover:text-pink-600 hover:underline"
          >
            Create one free
          </Link>
        </p>
      </div>
    </div>
  );
}