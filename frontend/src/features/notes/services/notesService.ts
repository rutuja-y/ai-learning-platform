import { apiRequest } from "@/lib/api/client";
import {
  NoteCreateRequest,
  NoteDeleteResponse,
  NoteDetail,
  NoteFilterParams,
  NoteListResponse,
  NotesGenerateRequest,
  NotesGenerateResponse,
  NoteUpdateRequest,
} from "../types/notes";

export async function generateNotes(
  data: NotesGenerateRequest
): Promise<NotesGenerateResponse> {
  return apiRequest<NotesGenerateResponse>("/notes/generate", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function saveNote(data: NoteCreateRequest): Promise<NoteDetail> {
  return apiRequest<NoteDetail>("/notes/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAllNotes(
  params?: NoteFilterParams
): Promise<NoteListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search?.trim()) searchParams.set("search", params.search.trim());
  if (params?.level) searchParams.set("level", params.level);
  if (params?.purpose) searchParams.set("purpose", params.purpose);
  if (params?.sort) searchParams.set("sort", params.sort);

  const query = searchParams.toString();
  const path = query ? `/notes/?${query}` : "/notes/";
  return apiRequest<NoteListResponse>(path, {
    method: "GET",
  });
}

export async function getNoteById(noteId: string): Promise<NoteDetail> {
  return apiRequest<NoteDetail>(`/notes/${noteId}`, {
    method: "GET",
  });
}

export async function updateNote(
  noteId: string,
  data: NoteUpdateRequest
): Promise<NoteDetail> {
  return apiRequest<NoteDetail>(`/notes/${noteId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteNote(noteId: string): Promise<NoteDeleteResponse> {
  return apiRequest<NoteDeleteResponse>(`/notes/${noteId}`, {
    method: "DELETE",
  });
}