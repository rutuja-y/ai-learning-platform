import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "@/features/auth/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar matching Home Page */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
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
            <Link
              href="/"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Home
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-12">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Website Title & Introduction */}
          <section className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              AI-Powered Personal Study Companion
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Sign in to your AI Learning Platform workspace
            </h1>

            <p className="text-base leading-relaxed text-slate-600">
              Upload your lecture PDFs, Markdown guides, or plain text notes, ask
              citation-backed questions with Retrieval-Augmented Generation, and
              streamline your exam revision.
            </p>

            <div className="space-y-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-bold text-slate-900">
                  Document Upload &amp; RAG Q&amp;A
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Preview `.pdf`, `.md`, and `.txt` files in-app and get answers
                  grounded strictly in your study material with page citations.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-bold text-slate-900">
                  Private &amp; Isolated Study Library
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Your uploaded files and indexed vector embeddings stay strictly
                  scoped to your student account.
                </p>
              </div>
            </div>
          </section>

          {/* Right Login Card */}
          <section className="flex justify-center lg:col-span-6 lg:justify-end">
            <Suspense
              fallback={
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-600 shadow-xs">
                  Loading...
                </div>
              }
            >
              <LoginForm />
            </Suspense>
          </section>
        </div>
      </main>
    </div>
  );
}