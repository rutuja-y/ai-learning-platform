import Link from "next/link";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export default function RegisterPage() {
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
              href="/login"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-12">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Platform Overview */}
          <section className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              Free Student Workspace
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Create your AI Learning Platform account
            </h1>

            <p className="text-base leading-relaxed text-slate-600">
              Build your personal knowledge base. Upload course materials, preview
              your documents anytime, and ask targeted study questions backed by
              page-level references.
            </p>

            <div className="space-y-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-bold text-slate-900">
                  Multi-Format Document Support
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Works seamlessly with PDFs, Markdown study notes, and plain text
                  (`.txt`) files.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-bold text-slate-900">
                  Grounded, Citation-Backed Answers
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Every AI response cites the exact document name and page number
                  used to generate the explanation.
                </p>
              </div>
            </div>
          </section>

          {/* Right Registration Card */}
          <section className="flex justify-center lg:col-span-6 lg:justify-end">
            <RegisterForm />
          </section>
        </div>
      </main>
    </div>
  );
}