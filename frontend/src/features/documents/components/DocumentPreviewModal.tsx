"use client";

import { useEffect, useState } from "react";
import { documentService } from "../services/documentService";
import { StudyDocument } from "../types/document";
import { ProcessingStatus } from "./ProcessingStatus";

interface DocumentPreviewModalProps {
  document: StudyDocument | null;
  onClose: () => void;
}

export function DocumentPreviewModal({
  document,
  onClose,
}: DocumentPreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isBinaryOffice, setIsBinaryOffice] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!document) return;

    let active = true;
    let objectUrl: string | null = null;

    setIsLoading(true);
    setError(null);
    setBlobUrl(null);
    setTextContent(null);
    setIsBinaryOffice(false);

    const ext = document.file_type.toLowerCase();

    documentService
      .fetchDocumentBlob(document.id)
      .then(async (blob) => {
        if (!active) return;
        if (ext === "pdf") {
          objectUrl = URL.createObjectURL(blob);
          setBlobUrl(objectUrl);
        } else if (ext === "docx" || ext === "pptx") {
          objectUrl = URL.createObjectURL(blob);
          setBlobUrl(objectUrl);
          setIsBinaryOffice(true);
        } else {
          const rawText = await blob.text();
          if (active) setTextContent(rawText);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load document content."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [document]);

  useEffect(() => {
    if (!document) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [document, onClose]);

  if (!document) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-lg bg-indigo-50 px-2 py-1 font-mono text-xs font-bold uppercase text-indigo-700">
              {document.file_type}
            </span>
            <h3
              className="truncate text-base font-bold text-slate-900"
              title={document.filename}
            >
              {document.filename}
            </h3>
            <ProcessingStatus status={document.status} />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Close
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-auto bg-slate-50 p-4">
          {isLoading && (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm font-medium text-slate-600">
                Loading document preview...
              </p>
            </div>
          )}

          {!isLoading && error && (
            <div className="flex h-full items-center justify-center">
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-center text-sm text-rose-700">
                {error}
              </div>
            </div>
          )}

          {!isLoading && !error && blobUrl && !isBinaryOffice && (
            <iframe
              src={blobUrl}
              title={document.filename}
              className="h-full w-full rounded-xl border border-slate-200 bg-white"
            />
          )}

          {!isLoading && !error && blobUrl && isBinaryOffice && (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-base font-bold text-slate-900">
                {document.filename}
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Inline browser preview is not available for .{document.file_type} files,
                but the text has been extracted and indexed for your Study Assistant.
              </p>
              <a
                href={blobUrl}
                download={document.filename}
                className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Download Original File
              </a>
            </div>
          )}

          {!isLoading && !error && textContent !== null && (
            <pre className="min-h-full whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-6 font-sans text-sm leading-relaxed text-slate-800">
              {textContent}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}