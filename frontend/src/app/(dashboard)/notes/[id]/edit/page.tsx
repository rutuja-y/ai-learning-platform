"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import NotesEditor from "@/features/notes/components/NotesEditor";
import { getNoteById, updateNote } from "@/features/notes/services/notesService";
import { NoteDetail, NoteUpdateRequest } from "@/features/notes/types/notes";

export default function EditNotePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const noteId = params.id;

  const [note, setNote] = useState<NoteDetail | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isLoading = Boolean(noteId) && resolvedId !== noteId;

  useEffect(() => {
    if (!noteId) return;

    let active = true;

    getNoteById(noteId)
      .then((data) => {
        if (!active) return;
        setNote(data);
        setLoadError(null);
        setResolvedId(noteId);
      })
      .catch((err) => {
        if (!active) return;
        setNote(null);
        setLoadError(
          err instanceof ApiError ? err.message : "Unable to load note for editing."
        );
        setResolvedId(noteId);
      });

    return () => {
      active = false;
    };
  }, [noteId]);

  const handleSave = async (payload: NoteUpdateRequest) => {
    if (!noteId) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      await updateNote(noteId, payload);
      router.push(`/notes/${noteId}`);
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : "Failed to save changes. Please try again."
      );
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        <p className="text-sm font-medium text-slate-600">Loading editor...</p>
      </div>
    );
  }

  if (loadError || !note) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-4">
        <p className="text-base font-bold text-slate-900">
          {loadError || "Note not found."}
        </p>
        <Link
          href="/notes"
          className="inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
        >
          Return to My Notes
        </Link>
      </div>
    );
  }

  return (
    <NotesEditor
      note={note}
      onSave={handleSave}
      isSaving={isSaving}
      error={saveError}
    />
  );
}