export type DocumentStatus = "uploaded" | "processing" | "completed" | "failed";

export interface StudyDocument {
  id: string;
  user_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  status: DocumentStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeleteDocumentResponse {
  message: string;
  document_id: string;
}

export interface AskQuestionRequest {
  question: string;
  document_ids?: string[];
}

export interface SourceReference {
  document_id: string;
  filename: string;
  page_number: number;
}

export interface AskQuestionResponse {
  answer: string;
  sources: SourceReference[];
}

export interface RagChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReference[];
  isError?: boolean;
  timestamp: string;
}