export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type NotesLength = "short" | "medium" | "detailed";

export type NotesPurpose =
  | "exam_preparation"
  | "conceptual_understanding"
  | "quick_revision";

export interface NotesGenerateRequest {
  topic: string;
  level: DifficultyLevel;
  length: NotesLength;
  purpose: NotesPurpose;
}

export interface NotesSection {
  heading: string;
  content: string;
}

export interface NotesGenerateResponse {
  title: string;
  introduction: string;
  sections: NotesSection[];
  key_takeaways: string[];
  conclusion: string;
  generation_parameters: NotesGenerateRequest;
}

// --- Module 3: Notes Library & History Types ---

export interface NoteCreateRequest {
  title: string;
  topic: string;
  introduction: string;
  sections: NotesSection[];
  key_takeaways: string[];
  conclusion: string;
  level: DifficultyLevel;
  length: NotesLength;
  purpose: NotesPurpose;
}

export interface NoteUpdateRequest {
  title?: string;
  topic?: string;
  introduction?: string;
  sections?: NotesSection[];
  key_takeaways?: string[];
  conclusion?: string;
}

export interface NoteSummary {
  id: string;
  title: string;
  topic: string;
  level: DifficultyLevel;
  length: NotesLength;
  purpose: NotesPurpose;
  created_at: string;
  updated_at: string;
}

export interface NoteDetail extends NoteSummary {
  introduction: string;
  sections: NotesSection[];
  key_takeaways: string[];
  conclusion: string;
}

export interface NoteListResponse {
  total: number;
  notes: NoteSummary[];
}

export interface NoteDeleteResponse {
  message: string;
  id: string;
}

export type NoteSortOption = "updated_desc" | "created_desc" | "title_asc";

export interface NoteFilterParams {
  search?: string;
  level?: DifficultyLevel | "";
  purpose?: NotesPurpose | "";
  sort?: NoteSortOption;
}