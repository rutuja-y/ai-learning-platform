"use client";

import Link from "next/link";
import { NoteSummary } from "../types/notes";

interface NotesCardProps {
  note: NoteSummary;
  viewMode: "grid" | "list";
  onDeleteClick: (note: NoteSummary) => void;
}

const LEVEL_BADGE: Record<NoteSummary["level"], string> = {
  beginner: "bg-emerald-50 text-emerald-700 border-emerald-200",
  intermediate: "bg-amber-50 text-amber-700 border-amber-200",
  advanced: "bg-rose-50 text-rose-700 border-rose-200",
};

const PURPOSE_LABEL: Record<NoteSummary["purpose"], string> = {
  exam_preparation: "Exam Prep",
  conceptual_understanding: "Conceptual",
  quick_revision: "Quick Revision",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function NotesCard({
  note,
  viewMode,
  onDeleteClick,
}: NotesCardProps) {
  if (viewMode === "list") {
    return (
      <div className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:px-5 hover:border-indigo-200 hover:shadow-sm transition">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/notes/${note.id}`}
              className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600 transition"
            >
              {note.title}
            </Link>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${LEVEL_BADGE[note.level]}`}
            >
              {note.level}
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              {PURPOSE_LABEL[note.purpose]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{note.topic}</span>
            <span>•</span>
            <span>Created {formatDate(note.created_at)}</span>
            <span>•</span>
            <span>Updated {formatDate(note.updated_at)}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/notes/${note.id}`}
            className="rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
          >
            View
          </Link>
          <Link
            href={`/notes/${note.id}/edit`}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDeleteClick(note)}
            className="rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition"
          >
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-200 hover:shadow-md transition-all">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${LEVEL_BADGE[note.level]}`}
          >
            {note.level}
          </span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            {PURPOSE_LABEL[note.purpose]}
          </span>
        </div>

        <div>
          <Link
            href={`/notes/${note.id}`}
            className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-indigo-600 transition"
          >
            {note.title}
          </Link>
          <p className="mt-1 truncate text-xs font-medium text-slate-500">
            Topic: <span className="text-slate-700">{note.topic}</span>
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-3.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Created {formatDate(note.created_at)}</span>
          <span>Updated {formatDate(note.updated_at)}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/notes/${note.id}`}
            className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            View
          </Link>
          <Link
            href={`/notes/${note.id}/edit`}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDeleteClick(note)}
            aria-label={`Delete ${note.title}`}
            className="rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}