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