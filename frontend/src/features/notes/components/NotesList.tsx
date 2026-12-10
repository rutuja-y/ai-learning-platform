"use client";

import Link from "next/link";
import { NoteSummary } from "../types/notes";
import NotesCard from "./NotesCard";

interface NotesListProps {
  notes: NoteSummary[];
  viewMode: "grid" | "list";
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onDeleteClick: (note: NoteSummary) => void;
}

export default function NotesList({
  notes,
  viewMode,
  hasActiveFilters,
  onResetFilters,
  onDeleteClick,
}: NotesListProps) {
  if (notes.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
        </div>

        <h3 className="mt-4 text-base font-bold text-slate-900">
          {hasActiveFilters ? "No matching notes found" : "Your notes library is empty"}
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          {hasActiveFilters
            ? "Try adjusting your search keywords or clearing your active filters."
            : "Generate structured AI study notes on any topic and save them here for quick revision."}
        </p>

        <div className="mt-6 flex justify-center gap-3">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Clear Search &amp; Filters
            </button>
          ) : (
            <Link
              href="/notes/generate"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
            >
              + Generate Your First Note
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div className="space-y-3">
        {notes.map((note) => (
          <NotesCard
            key={note.id}
            note={note}
            viewMode="list"
            onDeleteClick={onDeleteClick}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {notes.map((note) => (
        <NotesCard
          key={note.id}
          note={note}
          viewMode="grid"
          onDeleteClick={onDeleteClick}
        />
      ))}
    </div>
  );
}