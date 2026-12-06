import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-indigo-700 via-purple-700 to-pink-600 lg:flex-row">
      {/* Shared ambient glow orbs across the entire page */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-[28rem] w-[28rem] rounded-full bg-cyan-400/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[28rem] w-[28rem] rounded-full bg-fuchsia-400/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-indigo-400/30 blur-3xl" />

      {/* Subtle grid texture overlay for cohesion */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:24px_24px]" />

      {/* Left Website Title & Introduction Panel */}
      <section className="relative z-10 flex w-full flex-col justify-between p-8 text-white sm:p-12 lg:w-1/2 lg:border-r lg:border-white/15">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-lg font-extrabold tracking-tight shadow-lg backdrop-blur-md">
            AI
          </div>
          <div>
            <span className="block text-xl font-extrabold tracking-tight">
              AI Learning Platform
            </span>
            <span className="text-xs text-indigo-100">
              Intelligent Study &amp; Revision Companion
            </span>
          </div>
        </div>

        {/* Website Introduction */}
        <div className="my-8 max-w-lg space-y-5 lg:my-auto">
          <span className="inline-block rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
            About the Platform
          </span>

          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            AI Learning Platform: Study Smarter, Not Harder
          </h1>

          <p className="text-sm leading-relaxed text-indigo-100 sm:text-base">
            An all-in-one AI workspace built for students and self-learners.
            Upload your lecture PDFs, generate structured study notes, ask
            context-aware questions, and master topics through adaptive quizzes
            and flashcards.
          </p>

          {/* Key Platform Highlights */}
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <p className="text-sm font-bold">AI Notes &amp; Summaries</p>
              <p className="mt-1 text-xs text-indigo-100">
                Convert complex topics into clean, organized study notes.
              </p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <p className="text-sm font-bold">Document RAG Chat</p>
              <p className="mt-1 text-xs text-indigo-100">
                Upload PDFs and get instant answers grounded in your material.
              </p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <p className="text-sm font-bold">Smart Quizzes &amp; Flashcards</p>
              <p className="mt-1 text-xs text-indigo-100">
                Practice active recall with auto-generated questions.
              </p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <p className="text-sm font-bold">Personalized Learning Paths</p>
              <p className="mt-1 text-xs text-indigo-100">
                Track progress and follow step-by-step topic roadmaps.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-indigo-100/80">
          Secure authentication powered by FastAPI, JWT &amp; HTTP-only cookies
        </p>
      </section>

      {/* Right Login & Demo Access Panel (same unified background) */}
      <section className="relative z-10 flex w-full flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:w-1/2">
        <Suspense
          fallback={
            <div className="rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white backdrop-blur-md">
              Loading...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}