"use client";

import { useState } from "react";
import Link from "next/link";
import { NoteDetail } from "../types/notes";
import NotesSection from "./NotesSection";

interface NotesViewerProps {
  note: NoteDetail;
  onDeleteClick: () => void;
}

const PURPOSE_LABELS: Record<NoteDetail["purpose"], string> = {
  exam_preparation: "Exam Preparation",
  conceptual_understanding: "Conceptual Understanding",
  quick_revision: "Quick Revision",
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function NotesViewer({ note, onDeleteClick }: NotesViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const formatted = [
      `# ${note.title}`,
      `Topic: ${note.topic}`,
      "",
      note.introduction,
      "",
      ...note.sections.flatMap((s, idx) => [
        `## ${idx + 1}. ${s.heading}`,
        s.content,
        "",
      ]),
      "## Key Takeaways",
      ...note.key_takeaways.map((item) => `- ${item}`),
      "",
      "## Conclusion",
      note.conclusion,
    ].join("\n");

    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Back & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/notes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to My Notes
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            {copied ? "Copied!" : "Copy Notes"}
          </button>

          <Link
            href={`/notes/${note.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            Edit Note
          </Link>

          <button
            type="button"
            onClick={onDeleteClick}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-100 transition"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Main Note Document Card */}
      <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <header className="border-b border-slate-100 pb-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              {note.topic}
            </span>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700 capitalize">
              {note.level}
            </span>
            <span className="rounded-full bg-purple-50 px-3 py-1 text-purple-700 capitalize">
              {note.length}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
              {PURPOSE_LABELS[note.purpose]}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {note.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>Created: {formatDateTime(note.created_at)}</span>
            <span>Last updated: {formatDateTime(note.updated_at)}</span>
          </div>
        </header>

        {/* Introduction */}
        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-600">
            Introduction
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-700 whitespace-pre-line">
            {note.introduction}
          </p>
        </section>

        {/* Structured Sections (Reusing Module 2 NotesSection component) */}
        <section className="space-y-4">
          {note.sections.map((section, idx) => (
            <NotesSection key={idx} section={section} index={idx} />
          ))}
        </section>

        {/* Key Takeaways */}
        <section className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5 space-y-3">
          <h2 className="text-base font-bold text-indigo-950">Key Takeaways</h2>
          <ul className="space-y-2 text-sm text-slate-700">
            {note.key_takeaways.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Conclusion */}
        <section className="border-t border-slate-100 pt-5 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Conclusion
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-700 whitespace-pre-line">
            {note.conclusion}
          </p>
        </section>
      </article>
    </div>
  );
}