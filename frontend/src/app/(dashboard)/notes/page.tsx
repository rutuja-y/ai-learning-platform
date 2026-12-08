"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import DeleteConfirmation from "@/features/notes/components/DeleteConfirmation";
import NotesFilters from "@/features/notes/components/NotesFilters";
import NotesList from "@/features/notes/components/NotesList";
import NotesSearch from "@/features/notes/components/NotesSearch";
import { deleteNote, getAllNotes } from "@/features/notes/services/notesService";
import {
  DifficultyLevel,
  NoteSortOption,
  NotesPurpose,
  NoteSummary,
} from "@/features/notes/types/notes";

export default function NotesLibraryPage() {
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [totalNotes, setTotalNotes] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<DifficultyLevel | "">("");
  const [purpose, setPurpose] = useState<NotesPurpose | "">("");
  const [sort, setSort] = useState<NoteSortOption>("updated_desc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [noteToDelete, setNoteToDelete] = useState<NoteSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const hasActiveFilters = Boolean(search.trim() || level || purpose);

  const fetchNotes = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getAllNotes({
        search,
        level,
        purpose,
        sort,
      });
      setNotes(response.notes);
      setTotalNotes(response.total);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to load your saved notes. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [search, level, purpose, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchNotes]);

  const stats = useMemo(() => {
    const examPrep = notes.filter((n) => n.purpose === "exam_preparation").length;
    const other = notes.length - examPrep;
    return { examPrep, other };
  }, [notes]);

  const handleResetFilters = () => {
    setSearch("");
    setLevel("");
    setPurpose("");
    setSort("updated_desc");
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return;
    setIsDeleting(true);

    try {
      await deleteNote(noteToDelete.id);
      setNotes((prev) => prev.filter((item) => item.id !== noteToDelete.id));
      setTotalNotes((prev) => Math.max(0, prev - 1));
      setToastMessage(`Deleted "${noteToDelete.title}"`);
      setTimeout(() => setToastMessage(null), 3000);
      setNoteToDelete(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to delete note. Please try again."
      );
      setNoteToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            My Notes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            All your saved AI study materials organized for quick revision and editing.
          </p>
        </div>

        <Link
          href="/notes/generate"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Create Notes
        </Link>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {hasActiveFilters ? "Matching Notes" : "Total Saved Notes"}
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{totalNotes}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Exam Prep Notes
          </p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-600">{stats.examPrep}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Conceptual &amp; Quick Revision
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-800">{stats.other}</p>
        </div>
      </div>

      {/* Search, Filters & View Toggle Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <NotesSearch value={search} onChange={setSearch} />

        <div className="flex flex-wrap items-center gap-2.5">
          <NotesFilters
            level={level}
            purpose={purpose}
            sort={sort}
            onLevelChange={setLevel}
            onPurposeChange={setPurpose}
            onSortChange={setSort}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                viewMode === "grid"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              List
            </button>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {toastMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <NotesList
          notes={notes}
          viewMode={viewMode}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          onDeleteClick={setNoteToDelete}
        />
      )}

      <DeleteConfirmation
        isOpen={Boolean(noteToDelete)}
        noteTitle={noteToDelete?.title ?? ""}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}