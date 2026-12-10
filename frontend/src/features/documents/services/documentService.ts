import { apiRequest } from "@/lib/api/client";
import {
  AskQuestionRequest,
  AskQuestionResponse,
  CreateWorkspacePayload,
  DeleteDocumentResponse,
  PersistedChatMessage,
  StudyDocument,
  UpdateWorkspacePayload,
  Workspace,
} from "../types/document";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const documentService = {
  // Workspaces
  listWorkspaces(): Promise<Workspace[]> {
    return apiRequest<Workspace[]>("/workspaces", {
      method: "GET",
    });
  },

  createWorkspace(payload: CreateWorkspacePayload): Promise<Workspace> {
    return apiRequest<Workspace>("/workspaces", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateWorkspace(
    workspaceId: string,
    payload: UpdateWorkspacePayload
  ): Promise<Workspace> {
    return apiRequest<Workspace>(`/workspaces/${workspaceId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteWorkspace(
    workspaceId: string
  ): Promise<{ message: string; workspace_id: string }> {
    return apiRequest<{ message: string; workspace_id: string }>(
      `/workspaces/${workspaceId}`,
      {
        method: "DELETE",
      }
    );
  },

  listWorkspaceMessages(workspaceId: string): Promise<PersistedChatMessage[]> {
    return apiRequest<PersistedChatMessage[]>(
      `/workspaces/${workspaceId}/messages`,
      {
        method: "GET",
      }
    );
  },

  clearWorkspaceMessages(
    workspaceId: string
  ): Promise<{ message: string; workspace_id: string }> {
    return apiRequest<{ message: string; workspace_id: string }>(
      `/workspaces/${workspaceId}/messages`,
      {
        method: "DELETE",
      }
    );
  },

  // Documents
  uploadDocument(file: File, workspaceId: string): Promise<StudyDocument> {
    const formData = new FormData();
    formData.append("workspace_id", workspaceId);
    formData.append("file", file);

    return apiRequest<StudyDocument>("/documents/upload", {
      method: "POST",
      body: formData,
    });
  },

  listDocuments(workspaceId?: string): Promise<StudyDocument[]> {
    const query = workspaceId
      ? `?workspace_id=${encodeURIComponent(workspaceId)}`
      : "";
    return apiRequest<StudyDocument[]>(`/documents${query}`, {
      method: "GET",
    });
  },

  getDocument(documentId: string): Promise<StudyDocument> {
    return apiRequest<StudyDocument>(`/documents/${documentId}`, {
      method: "GET",
    });
  },

  async fetchDocumentBlob(documentId: string): Promise<Blob> {
    const response = await fetch(`${API_URL}/documents/${documentId}/content`, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`Failed to load document preview (${response.status}).`);
    }

    return response.blob();
  },

  deleteDocument(documentId: string): Promise<DeleteDocumentResponse> {
    return apiRequest<DeleteDocumentResponse>(`/documents/${documentId}`, {
      method: "DELETE",
    });
  },

  askQuestion(payload: AskQuestionRequest): Promise<AskQuestionResponse> {
    return apiRequest<AskQuestionResponse>("/documents/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};