import { apiRequest } from "@/lib/api/client";
import {
  NotesGenerateRequest,
  NotesGenerateResponse,
} from "../types/notes";

export async function generateNotes(
  data: NotesGenerateRequest
): Promise<NotesGenerateResponse> {
  return apiRequest<NotesGenerateResponse>("/notes/generate", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
