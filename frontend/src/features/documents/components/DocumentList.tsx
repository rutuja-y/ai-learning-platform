"use client";

import { StudyDocument } from "../types/document";
import { DocumentCard } from "./DocumentCard";

interface DocumentListProps {
  documents: StudyDocument[];
  isLoading: boolean;
  error: string | null;
  selectedDocIds: string[];
  deletingIds: Record<string, boolean>;
  onToggleSelect: (documentId: string) => void;
  onClearSelection: () => void;
  onPreview: (document: StudyDocument) => void;
  onDelete: (documentId: string, filename: string) => void;
  onRetry: () => void;
}

export function DocumentList({
  documents,
  isLoading,
  error,
  selectedDocIds,
  deletingIds,
  onToggleSelect,
  onClearSelection,
  onPreview,
  onDelete,
  onRetry,
}: DocumentListProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Uploaded documents</h2>
          <p className="text-xs text-slate-500">
            Click a file or eye icon to preview, or check boxes to filter Q&amp;A
          </p>
        </div>

        {selectedDocIds.length > 0 && (
          <button
            type="button"
            onClick={onClearSelection}
            className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Clear ({selectedDocIds.length})
          </button>
        )}
      </div>

      {isLoading && (
        <div className="space-y-2.5">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-16 animate-pulse rounded-xl border border-slate-100 bg-slate-100"
            />
          ))}
        </div>
      )}

      {!isLoading && error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center">
          <p className="text-xs font-medium text-rose-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && documents.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">No documents uploaded yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Upload a PDF, Markdown, or Text file above to begin asking questions.
          </p>
        </div>
      )}

      {!isLoading && !error && documents.length > 0 && (
        <div className="space-y-2.5">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              isSelected={selectedDocIds.includes(doc.id)}
              isDeleting={Boolean(deletingIds[doc.id])}
              onToggleSelect={onToggleSelect}
              onPreview={onPreview}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}