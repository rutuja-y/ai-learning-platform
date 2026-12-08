"use client";

import { StudyDocument } from "../types/document";
import { ProcessingStatus } from "./ProcessingStatus";

interface DocumentCardProps {
  document: StudyDocument;
  isSelected: boolean;
  isDeleting: boolean;
  onToggleSelect: (documentId: string) => void;
  onPreview: (document: StudyDocument) => void;
  onDelete: (documentId: string, filename: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
}

export function DocumentCard({
  document,
  isSelected,
  isDeleting,
  onToggleSelect,
  onPreview,
  onDelete,
}: DocumentCardProps) {
  const isCompleted = document.status === "completed";

  return (
    <div
      className={`rounded-xl border p-3.5 transition ${
        isSelected
          ? "border-indigo-400 bg-indigo-50/40"
          : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <input
            type="checkbox"
            checked={isSelected}
            disabled={!isCompleted}
            onChange={() => onToggleSelect(document.id)}
            title={
              isCompleted
                ? "Select document to focus Q&A"
                : "Only completed documents can be queried"
            }
            className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          />

          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onPreview(document)}
              className="block max-w-full truncate text-left text-sm font-semibold text-slate-900 hover:text-indigo-600 hover:underline"
              title={`View ${document.filename}`}
            >
              {document.filename}
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] uppercase text-slate-700">
                {document.file_type}
              </span>
              <span>{formatFileSize(document.file_size)}</span>
              <span>&bull;</span>
              <span>{formatDate(document.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <ProcessingStatus status={document.status} />

          {/* View / Preview Document Button */}
          <button
            type="button"
            onClick={() => onPreview(document)}
            title="View uploaded document"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
          </button>

          {/* Delete Document Button */}
          <button
            type="button"
            onClick={() => onDelete(document.id, document.filename)}
            disabled={isDeleting}
            title="Delete document"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? (
              <span className="px-1 text-xs font-medium">...</span>
            ) : (
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {document.status === "failed" && document.error_message && (
        <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {document.error_message}
        </div>
      )}
    </div>
  );
}