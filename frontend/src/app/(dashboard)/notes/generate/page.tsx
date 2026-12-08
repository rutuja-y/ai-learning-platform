"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import NotesDisplay from "@/features/notes/components/NotesDisplay";
import NotesForm from "@/features/notes/components/NotesForm";
import { generateNotes } from "@/features/notes/services/notesService";
import {
  NotesGenerateRequest,
  NotesGenerateResponse,
} from "@/features/notes/types/notes";

export default function GenerateNotesPage() {
  const [notes, setNotes] = useState<NotesGenerateResponse | null>(null);
  const [lastRequest, setLastRequest] = useState<NotesGenerateRequest | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (request: NotesGenerateRequest) => {
    setIsLoading(true);
    setError(null);
    setLastRequest(request);

    try {
      const result = await generateNotes(request);
      setNotes(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred while generating notes.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!lastRequest) return;
    await handleGenerate(lastRequest);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Generate AI Notes
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Customize your topic, difficulty level, length, and study purpose to
          generate structured study notes.
        </p>
      </div>

      <NotesForm onSubmit={handleGenerate} isLoading={isLoading} />

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {isLoading && !notes && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-700">
            Crafting your structured study notes...
          </p>
        </div>
      )}

      {notes && (
        <NotesDisplay
          notes={notes}
          onRegenerate={handleRegenerate}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}