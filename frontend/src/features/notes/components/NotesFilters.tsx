"use client";

import {
  DifficultyLevel,
  NoteSortOption,
  NotesPurpose,
} from "../types/notes";

interface NotesFiltersProps {
  level: DifficultyLevel | "";
  purpose: NotesPurpose | "";
  sort: NoteSortOption;
  onLevelChange: (level: DifficultyLevel | "") => void;
  onPurposeChange: (purpose: NotesPurpose | "") => void;
  onSortChange: (sort: NoteSortOption) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export default function NotesFilters({
  level,
  purpose,
  sort,
  onLevelChange,
  onPurposeChange,
  onSortChange,
  onReset,
  hasActiveFilters,
}: NotesFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <select
        value={level}
        onChange={(e) => onLevelChange(e.target.value as DifficultyLevel | "")}
        aria-label="Filter by difficulty level"
        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition"
      >
        <option value="">All Levels</option>
        <option value="beginner">Beginner</option>
        <option value="intermediate">Intermediate</option>
        <option value="advanced">Advanced</option>
      </select>

      <select
        value={purpose}
        onChange={(e) => onPurposeChange(e.target.value as NotesPurpose | "")}
        aria-label="Filter by study purpose"
        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition"
      >
        <option value="">All Purposes</option>
        <option value="exam_preparation">Exam Preparation</option>
        <option value="conceptual_understanding">Conceptual Understanding</option>
        <option value="quick_revision">Quick Revision</option>
      </select>

      <select
        value={sort}
        onChange={(e) => onSortChange(e.target.value as NoteSortOption)}
        aria-label="Sort notes"
        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition"
      >
        <option value="updated_desc">Recently Updated</option>
        <option value="created_desc">Newest Created</option>
        <option value="title_asc">Title (A–Z)</option>
      </select>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
        >
          Reset
        </button>
      )}
    </div>
  );
}