"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { documentService } from "../services/documentService";
import { StudyDocument } from "../types/document";

export function useDocuments() {
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});

  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await documentService.listDocuments();
      setDocuments(items);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load your uploaded documents.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const uploadDocument = useCallback(
    async (file: File): Promise<StudyDocument> => {
      const created = await documentService.uploadDocument(file);
      await fetchDocuments();
      return created;
    },
    [fetchDocuments]
  );

  const deleteDocument = useCallback(async (documentId: string): Promise<void> => {
    setDeletingIds((prev) => ({ ...prev, [documentId]: true }));
    try {
      await documentService.deleteDocument(documentId);
      setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
    } finally {
      setDeletingIds((prev) => {
        const next = { ...prev };
        delete next[documentId];
        return next;
      });
    }
  }, []);

  return {
    documents,
    isLoading,
    error,
    deletingIds,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
  };
}