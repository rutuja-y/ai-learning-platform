"use client";

import { useState } from "react";
import { DocumentChat } from "@/features/documents/components/DocumentChat";
import { DocumentList } from "@/features/documents/components/DocumentList";
import { DocumentPreviewModal } from "@/features/documents/components/DocumentPreviewModal";
import { DocumentUpload } from "@/features/documents/components/DocumentUpload";
import { useDocuments } from "@/features/documents/hooks/useDocuments";
import { StudyDocument } from "@/features/documents/types/document";
import { ApiError } from "@/lib/api/client";

export default function DocumentsPage() {
  const {
    documents,
    isLoading,
    error,
    deletingIds,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
  } = useDocuments();

  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [previewDoc, setPreviewDoc] = useState<StudyDocument | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleToggleSelect = (documentId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(documentId)
        ? prev.filter((id) => id !== documentId)
        : [...prev, documentId]
    );
  };

  const handleDelete = async (documentId: string, filename: string) => {
    const confirmed = window.confirm(
      `Delete "${filename}"? This will remove the file and its indexed study data.`
    );
    if (!confirmed) return;

    setActionError(null);
    try {
      await deleteDocument(documentId);
      setSelectedDocIds((prev) => prev.filter((id) => id !== documentId));
      if (previewDoc?.id === documentId) {
        setPreviewDoc(null);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError("Failed to delete document. Please try again.");
      }
    }
  };

  const validSelectedIds = selectedDocIds.filter((id) =>
    documents.some((doc) => doc.id === id && doc.status === "completed")
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Documents</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload PDF, Markdown, or Text notes, preview your files, and ask questions
          grounded in your material.
        </p>
      </div>

      {actionError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <DocumentUpload onUpload={uploadDocument} />

          <DocumentList
            documents={documents}
            isLoading={isLoading}
            error={error}
            selectedDocIds={validSelectedIds}
            deletingIds={deletingIds}
            onToggleSelect={handleToggleSelect}
            onClearSelection={() => setSelectedDocIds([])}
            onPreview={(doc) => setPreviewDoc(doc)}
            onDelete={handleDelete}
            onRetry={fetchDocuments}
          />
        </div>

        <div className="lg:col-span-7">
          <DocumentChat
            documents={documents}
            selectedDocIds={validSelectedIds}
          />
        </div>
      </div>

      <DocumentPreviewModal
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}