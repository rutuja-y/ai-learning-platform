"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { documentService } from "../services/documentService";
import { StudyDocument, Workspace } from "../types/document";

export function useDocuments() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState<boolean>(true);

  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});

  const fetchWorkspaces = useCallback(async () => {
    setIsLoadingWorkspaces(true);
    try {
      const items = await documentService.listWorkspaces();
      setWorkspaces(items);
      setActiveWorkspaceId((prev) => {
        if (prev && items.some((ws) => ws.id === prev)) return prev;
        return items[0]?.id ?? null;
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load study workspaces.");
      }
    } finally {
      setIsLoadingWorkspaces(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const fetchDocuments = useCallback(async () => {
    if (!activeWorkspaceId) {
      setDocuments([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const items = await documentService.listDocuments(activeWorkspaceId);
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
  }, [activeWorkspaceId]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const createWorkspace = useCallback(
    async (title: string, description?: string): Promise<Workspace> => {
      const created = await documentService.createWorkspace({
        title,
        description,
      });
      setWorkspaces((prev) => [created, ...prev]);
      setActiveWorkspaceId(created.id);
      return created;
    },
    []
  );

  const renameWorkspace = useCallback(
    async (workspaceId: string, title: string): Promise<Workspace> => {
      const updated = await documentService.updateWorkspace(workspaceId, {
        title,
      });
      setWorkspaces((prev) =>
        prev.map((ws) => (ws.id === workspaceId ? updated : ws))
      );
      return updated;
    },
    []
  );

  const deleteWorkspace = useCallback(
    async (workspaceId: string): Promise<void> => {
      await documentService.deleteWorkspace(workspaceId);
      const remaining = await documentService.listWorkspaces();
      setWorkspaces(remaining);
      setActiveWorkspaceId((prev) =>
        prev === workspaceId ? (remaining[0]?.id ?? null) : prev
      );
    },
    []
  );

  const uploadDocument = useCallback(
    async (file: File): Promise<StudyDocument> => {
      if (!activeWorkspaceId) {
        throw new Error("No active workspace selected.");
      }
      const created = await documentService.uploadDocument(
        file,
        activeWorkspaceId
      );
      await Promise.all([fetchDocuments(), fetchWorkspaces()]);
      return created;
    },
    [activeWorkspaceId, fetchDocuments, fetchWorkspaces]
  );

  const deleteDocument = useCallback(
    async (documentId: string): Promise<void> => {
      setDeletingIds((prev) => ({ ...prev, [documentId]: true }));
      try {
        await documentService.deleteDocument(documentId);
        setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
        await fetchWorkspaces();
      } finally {
        setDeletingIds((prev) => {
          const next = { ...prev };
          delete next[documentId];
          return next;
        });
      }
    },
    [fetchWorkspaces]
  );

  const activeWorkspace =
    workspaces.find((ws) => ws.id === activeWorkspaceId) ?? null;

  return {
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
  };
}