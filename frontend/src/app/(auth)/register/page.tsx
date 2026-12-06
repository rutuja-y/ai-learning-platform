import { RegisterForm } from "@/features/auth/components/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-indigo-700 via-purple-700 to-pink-600 lg:flex-row">
      {/* Shared ambient glow orbs across the entire page */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-[28rem] w-[28rem] rounded-full bg-cyan-400/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[28rem] w-[28rem] rounded-full bg-fuchsia-400/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-indigo-400/30 blur-3xl" />

      {/* Subtle grid texture overlay for cohesion */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:24px_24px]" />

      {/* Left Website Title & Onboarding Panel */}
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

        {/* Platform Introduction & Benefits */}
        <div className="my-8 max-w-lg space-y-5 lg:my-auto">
          <span className="inline-block rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
            Get Started Free
          </span>

          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Build Your Personal AI Study Workspace
          </h1>

          <p className="text-sm leading-relaxed text-indigo-100 sm:text-base">
            Create your account in seconds to organize lecture notes, chat with
            uploaded PDFs using RAG, and track your mastery across every topic.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                1
              </span>
              <div>
                <p className="text-sm font-bold">Upload &amp; Organize Materials</p>
                <p className="text-xs text-indigo-100">
                  Keep all your course PDFs, summaries, and notes in one private library.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                2
              </span>
              <div>
                <p className="text-sm font-bold">Generate Quizzes &amp; Flashcards</p>
                <p className="text-xs text-indigo-100">
                  Turn any topic or document into instant practice tests and revision decks.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                3
              </span>
              <div>
                <p className="text-sm font-bold">Track Your Learning Progress</p>
                <p className="text-xs text-indigo-100">
                  Follow personalized learning paths and monitor quiz performance over time.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-indigo-100/80">
          Your notes and documents remain private to your account
        </p>
      </section>

      {/* Right Registration Form Panel (same unified background) */}
      <section className="relative z-10 flex w-full flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:w-1/2">
        <RegisterForm />
      </section>
    </main>
  );
}