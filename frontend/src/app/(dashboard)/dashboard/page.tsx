"use client";

import Link from "next/link";
import { useAuth } from "@/features/auth/hooks/useAuth";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* Project Title & Overview Hero Card */}
      <section className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 p-6 text-white shadow-sm sm:p-8">
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
          AI Learning Platform
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Welcome back, {user?.name ?? "Student"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100">
          Your personal AI-powered study workspace. Upload lecture PDFs,
          Markdown guides, or text notes to ask citation-grounded questions and
          generate structured study notes.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/documents"
            className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            Go to My Documents &amp; RAG
          </Link>
          <Link
            href="/notes/generate"
            className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
          >
            Generate AI Notes
          </Link>
        </div>
      </section>

      {/* Active Learning Modules Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                My Documents &amp; AI Q&amp;A
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Active
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Upload `.pdf`, `.md`, or `.txt` files, preview your uploaded study
              materials in-app, and ask questions with page-level source
              citations.
            </p>
          </div>
          <div className="mt-5">
            <Link
              href="/documents"
              className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Open Documents Workspace &rarr;
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                AI Notes Generation
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Active
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Generate customized, structured study notes tailored to your
              difficulty level, length, and study purpose.
            </p>
          </div>
          <div className="mt-5">
            <Link
              href="/notes/generate"
              className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Generate AI Notes &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Student Profile Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Student Profile</h2>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            {user?.is_active ? "Active" : "Inactive"}
          </span>
        </div>
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
            <dt className="text-slate-500">Full Name</dt>
            <dd className="font-semibold text-slate-900">{user?.name}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-800">{user?.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Account ID</dt>
            <dd className="truncate font-mono text-xs text-slate-600">
              {user?.id}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}