export type DocumentStatus = "uploaded" | "processing" | "completed" | "failed";

export type StudyMode =
  | "qa"
  | "quick_summary"
  | "detailed_notes"
  | "important_concepts"
  | "exam_revision"
  | "chapter_summary";

export type ExplanationStyle =
  | "beginner"
  | "intermediate"
  | "advanced"
  | "example_based"
  | "analogy_based";

export interface Workspace {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  document_count: number;
  max_documents: number;
  created_at: string;
  updated_at: string;
}

export interface CreateWorkspacePayload {
  title: string;
  description?: string;
}

export interface UpdateWorkspacePayload {
  title?: string;
  description?: string;
}

export interface StudyDocument {
  id: string;
  user_id: string;
  workspace_id: string | null;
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
  workspace_id?: string;
  document_ids?: string[];
  mode?: StudyMode;
  style?: ExplanationStyle;
}

export interface SourceReference {
  document_id: string;
  filename: string;
}

export interface AskQuestionResponse {
  answer: string;
  sources: SourceReference[];
  mode?: string | null;
  style?: string | null;
}

export interface PersistedChatMessage {
  id: string;
  workspace_id: string;
  role: "user" | "assistant";
  content: string;
  mode: string | null;
  style: string | null;
  sources: SourceReference[];
  created_at: string;
}

export interface RagChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: string | null;
  style?: string | null;
  sources?: SourceReference[];
  isError?: boolean;
  timestamp: string;
}