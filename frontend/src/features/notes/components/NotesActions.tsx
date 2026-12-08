"use client";

import { useState } from "react";
import Link from "next/link";
import { saveNote } from "../services/notesService";
import { NotesGenerateResponse } from "../types/notes";

interface NotesActionsProps {
  notes: NotesGenerateResponse;
  onRegenerate: () => Promise<void>;
  isLoading: boolean;
}

export default function NotesActions({
  notes,
  onRegenerate,
  isLoading,
}: NotesActionsProps) {
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedState, setSavedState] = useState<{
    forNotes: NotesGenerateResponse;
    id: string;
  } | null>(null);
  const [errorState, setErrorState] = useState<{
    forNotes: NotesGenerateResponse;
    message: string;
  } | null>(null);

  const savedNoteId = savedState?.forNotes === notes ? savedState.id : null;
  const saveError = errorState?.forNotes === notes ? errorState.message : null;

  const handleCopy = async () => {
    const formatted = [
      `# ${notes.title}`,
      "",
      notes.introduction,
      "",
      ...notes.sections.flatMap((s, idx) => [
        `## ${idx + 1}. ${s.heading}`,
        s.content,
        "",
      ]),
      "## Key Takeaways",
      ...notes.key_takeaways.map((item) => `- ${item}`),
      "",
      "## Conclusion",
      notes.conclusion,
    ].join("\n");

    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    if (saving || savedNoteId) return;
    setSaving(true);
    setErrorState(null);

    try {
      const saved = await saveNote({
        title: notes.title,
        topic: notes.generation_parameters.topic,
        introduction: notes.introduction,
        sections: notes.sections,
        key_takeaways: notes.key_takeaways,
        conclusion: notes.conclusion,
        level: notes.generation_parameters.level,
        length: notes.generation_parameters.length,
        purpose: notes.generation_parameters.purpose,
      });
      setSavedState({ forNotes: notes, id: saved.id });
    } catch (err) {
      setErrorState({
        forNotes: notes,
        message:
          err instanceof Error ? err.message : "Failed to save notes. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center gap-2.5">
        {savedNoteId ? (
          <Link
            href={`/notes/${savedNoteId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Saved! Open Note
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleSave}
            disabled={isLoading || saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {saving ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                Save to Library
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          disabled={isLoading || saving}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
        >
          {copied ? "Copied!" : "Copy Notes"}
        </button>

        <button
          type="button"
          onClick={onRegenerate}
          disabled={isLoading || saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition"
        >
          {isLoading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Regenerating...
            </>
          ) : (
            "Regenerate"
          )}
        </button>
      </div>

      {saveError && (
        <p className="text-xs font-medium text-rose-600">{saveError}</p>
      )}
    </div>
  );
}