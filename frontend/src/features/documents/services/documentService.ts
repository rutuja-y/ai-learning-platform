import { apiRequest } from "@/lib/api/client";
import {
  AskQuestionRequest,
  AskQuestionResponse,
  DeleteDocumentResponse,
  StudyDocument,
} from "../types/document";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const documentService = {
  uploadDocument(file: File): Promise<StudyDocument> {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<StudyDocument>("/documents/upload", {
      method: "POST",
      body: formData,
    });
  },

  listDocuments(): Promise<StudyDocument[]> {
    return apiRequest<StudyDocument[]>("/documents", {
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