"use client";

import Link from "next/link";
import { useAuth } from "@/features/auth/hooks/useAuth";

const FEATURES = [
  {
    title: "Document Upload & RAG Chat",
    description:
      "Upload PDF, Markdown, or plain text study materials and ask questions answered strictly from your notes with page citations.",
    badge: "Available Now",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    title: "AI Notes & Concept Explainer",
    description:
      "Generate clean, structured revision summaries and ask follow-up clarifications on complex topics.",
    badge: "Coming Soon",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    title: "Smart Quizzes & Flashcards",
    description:
      "Turn your study topics into interactive practice quizzes and active-recall flashcard decks.",
    badge: "Coming Soon",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    title: "Personalized Learning Paths",
    description:
      "Follow step-by-step topic roadmaps and monitor your study streaks and quiz accuracy.",
    badge: "Coming Soon",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
];

export default function HomePage() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-sm font-extrabold text-white shadow-sm">
              AI
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              AI Learning Platform
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {!isLoading && isAuthenticated && user ? (
              <>
                <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    {user.name}
                  </span>
                </div>
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Open Workspace
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              AI-Powered Personal Study Companion
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              AI Learning Platform
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              A unified workspace designed to help students organize lecture notes,
              upload study documents, ask citation-backed questions using Retrieval-Augmented
              Generation (RAG), and master concepts faster.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              {!isLoading && isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard"
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700"
                  >
                    Go to Dashboard
                  </Link>
                  <Link
                    href="/documents"
                    className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                  >
                    Open My Documents
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700"
                  >
                    Sign In / Quick Demo
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                  >
                    Create Free Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Platform Capabilities Overview */}
        <section className="mx-auto max-w-6xl px-6 py-14">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-slate-900">
              Everything You Need to Study Smarter
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Built with modular AI tools tailored for structured revision and active recall.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {FEATURES.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}