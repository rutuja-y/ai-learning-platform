"use client";

import { useState } from "react";
import { DocumentChat } from "@/features/documents/components/DocumentChat";
import { DocumentList } from "@/features/documents/components/DocumentList";
import { DocumentPreviewModal } from "@/features/documents/components/DocumentPreviewModal";
import { DocumentUpload } from "@/features/documents/components/DocumentUpload";
import { WorkspaceBar } from "@/features/documents/components/WorkspaceBar";
import { useDocuments } from "@/features/documents/hooks/useDocuments";
import { StudyDocument } from "@/features/documents/types/document";
import { ApiError } from "@/lib/api/client";

export default function DocumentsPage() {
  const {
    workspaces,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    isLoadingWorkspaces,
    createWorkspace,
    renameWorkspace,
    deleteWorkspace,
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

  const handleSelectWorkspace = (workspaceId: string) => {
    setSelectedDocIds([]);
    setPreviewDoc(null);
    setActionError(null);
    setActiveWorkspaceId(workspaceId);
  };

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
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-slate-900">Study Workspaces</h1>
        <p className="mt-1 text-sm text-slate-600">
          Organize up to 3 study files per workspace (.pdf, .docx, .pptx, .md, .txt)
          and generate tailored notes, summaries, or grounded Q&amp;A.
        </p>
      </div>

      <WorkspaceBar
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        isLoading={isLoadingWorkspaces}
        onSelectWorkspace={handleSelectWorkspace}
        onCreateWorkspace={createWorkspace}
        onRenameWorkspace={renameWorkspace}
        onDeleteWorkspace={deleteWorkspace}
      />

      {actionError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <DocumentUpload
            workspaceId={activeWorkspaceId}
            currentFileCount={documents.length}
            maxFiles={activeWorkspace?.max_documents ?? 3}
            onUpload={uploadDocument}
          />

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
            workspaceId={activeWorkspaceId}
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