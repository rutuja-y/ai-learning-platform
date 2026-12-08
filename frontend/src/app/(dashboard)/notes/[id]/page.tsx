"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import DeleteConfirmation from "@/features/notes/components/DeleteConfirmation";
import NotesViewer from "@/features/notes/components/NotesViewer";
import { deleteNote, getNoteById } from "@/features/notes/services/notesService";
import { NoteDetail } from "@/features/notes/types/notes";

export default function NoteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const noteId = params.id;

  const [note, setNote] = useState<NoteDetail | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isLoading = Boolean(noteId) && resolvedId !== noteId;

  useEffect(() => {
    if (!noteId) return;

    let active = true;

    getNoteById(noteId)
      .then((data) => {
        if (!active) return;
        setNote(data);
        setError(null);
        setResolvedId(noteId);
      })
      .catch((err) => {
        if (!active) return;
        setNote(null);
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load this note."
        );
        setResolvedId(noteId);
      });

    return () => {
      active = false;
    };
  }, [noteId]);

  const handleConfirmDelete = async () => {
    if (!note) return;
    setIsDeleting(true);
    try {
      await deleteNote(note.id);
      router.push("/notes");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to delete note."
      );
      setShowDeleteModal(false);
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        <p className="text-sm font-medium text-slate-600">Loading note...</p>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-4">
        <p className="text-base font-bold text-slate-900">
          {error || "Note not found."}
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
    <>
      <NotesViewer
        note={note}
        onDeleteClick={() => setShowDeleteModal(true)}
      />

      <DeleteConfirmation
        isOpen={showDeleteModal}
        noteTitle={note.title}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </>
  );
}