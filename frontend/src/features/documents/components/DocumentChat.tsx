"use client";

import React, { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { documentService } from "../services/documentService";
import {
  ExplanationStyle,
  RagChatMessage,
  StudyDocument,
  StudyMode,
} from "../types/document";
import { ChatMessage } from "./ChatMessage";

interface DocumentChatProps {
  workspaceId: string | null;
  documents: StudyDocument[];
  selectedDocIds: string[];
}

const STUDY_MODES: { value: StudyMode; label: string; defaultPrompt: string }[] = [
  {
    value: "qa",
    label: "Direct Q&A",
    defaultPrompt: "",
  },
  {
    value: "quick_summary",
    label: "Quick Summary",
    defaultPrompt: "Provide a concise quick summary of the uploaded study materials.",
  },
  {
    value: "detailed_notes",
    label: "Detailed Notes",
    defaultPrompt: "Generate comprehensive, structured study notes from the uploaded materials.",
  },
  {
    value: "important_concepts",
    label: "Important Concepts",
    defaultPrompt: "Extract and explain all important concepts, definitions, and key terms.",
  },
  {
    value: "exam_revision",
    label: "Exam Revision Sheet",
    defaultPrompt: "Create an exam revision sheet with key facts and self-check practice questions.",
  },
  {
    value: "chapter_summary",
    label: "Section-by-Section Summary",
    defaultPrompt: "Provide a clear section-by-section summary of the study material.",
  },
];

const EXPLANATION_STYLES: { value: ExplanationStyle; label: string }[] = [
  { value: "beginner", label: "Beginner-Friendly" },
  { value: "intermediate", label: "Standard Academic" },
  { value: "advanced", label: "Advanced / Technical" },
  { value: "example_based", label: "Example-Based" },
  { value: "analogy_based", label: "Analogy-Based" },
];

export function DocumentChat({
  workspaceId,
  documents,
  selectedDocIds,
}: DocumentChatProps) {
  const [messages, setMessages] = useState<RagChatMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<StudyMode>("qa");
  const [style, setStyle] = useState<ExplanationStyle>("intermediate");
  const [isAsking, setIsAsking] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const completedDocuments = documents.filter((doc) => doc.status === "completed");
  const hasQueryableDocs = completedDocuments.length > 0;
  const activeModeConfig =
    STUDY_MODES.find((item) => item.value === mode) ?? STUDY_MODES[0];

  useEffect(() => {
    if (!workspaceId) {
      setMessages([]);
      return;
    }

    let active = true;
    setIsLoadingHistory(true);
    setMessages([]);

    documentService
      .listWorkspaceMessages(workspaceId)
      .then((savedMessages) => {
        if (!active) return;
        setMessages(
          savedMessages.map((msg) => ({
            id: msg.id,
            role: msg.role,
            content: msg.content,
            mode: msg.mode,
            style: msg.style,
            sources: msg.sources,
            timestamp: msg.created_at,
          }))
        );
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err instanceof ApiError
            ? `Could not load workspace chat history: ${err.message}`
            : "Could not load workspace chat history.";
        setMessages([
          {
            id: `history-error-${Date.now()}`,
            role: "assistant",
            content: msg,
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAsking]);

  const handleClearHistory = async () => {
    if (!workspaceId) {
      setMessages([]);
      return;
    }
    try {
      await documentService.clearWorkspaceMessages(workspaceId);
      setMessages([]);
    } catch {
      setMessages([]);
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || isAsking || !hasQueryableDocs) return;

    const trimmed = question.trim() || activeModeConfig.defaultPrompt;
    if (!trimmed) return;

    const userMsg: RagChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      mode,
      style,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setIsAsking(true);

    try {
      const response = await documentService.askQuestion({
        question: trimmed,
        workspace_id: workspaceId,
        document_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined,
        mode,
        style,
      });

      const assistantMsg: RagChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.answer,
        mode: response.mode ?? mode,
        style: response.style ?? style,
        sources: response.sources,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorText =
        err instanceof ApiError
          ? err.message
          : "Unable to generate an answer right now. Please try again.";

      const errorMsg: RagChatMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: errorText,
        isError: true,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsAsking(false);
    }
  };

  const canSubmit =
    Boolean(workspaceId) &&
    hasQueryableDocs &&
    !isAsking &&
    (question.trim().length > 0 || mode !== "qa");

  return (
    <section className="flex h-[680px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Study Assistant
            </h2>
            <p className="text-xs text-slate-500">
              {!hasQueryableDocs
                ? "Upload a study file to start asking questions or generating notes"
                : selectedDocIds.length > 0
                  ? `Focused on ${selectedDocIds.length} selected document${
                      selectedDocIds.length > 1 ? "s" : ""
                    }`
                  : `Searching across all ${completedDocuments.length} completed document${
                      completedDocuments.length > 1 ? "s" : ""
                    } in this workspace`}
            </p>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Clear history
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label
              htmlFor="study-mode-select"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              Study Mode
            </label>
            <select
              id="study-mode-select"
              value={mode}
              onChange={(e) => setMode(e.target.value as StudyMode)}
              disabled={isAsking}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              {STUDY_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="explanation-style-select"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              Explanation Style
            </label>
            <select
              id="explanation-style-select"
              value={style}
              onChange={(e) => setStyle(e.target.value as ExplanationStyle)}
              disabled={isAsking}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              {EXPLANATION_STYLES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {isLoadingHistory ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs font-medium text-slate-500">
              Loading workspace chat history...
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="max-w-sm space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Grounded Study Assistant
              </p>
              <p className="text-xs leading-relaxed text-slate-500">
                Ask questions or switch Study Modes above to generate summaries,
                detailed notes, key concepts, or exam revision sheets grounded in
                your workspace files.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        )}

        {isAsking && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
              Analyzing your study material and generating response...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleAskSubmit}
        className="border-t border-slate-200 bg-slate-50/70 p-4"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={!hasQueryableDocs || isAsking}
            placeholder={
              !hasQueryableDocs
                ? "Upload a study file first..."
                : mode === "qa"
                  ? "e.g., Explain the concept of database normalization..."
                  : `Optional focus topic (or click Generate for full ${activeModeConfig.label})...`
            }
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={!canSubmit}
            className="shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAsking ? "Generating..." : mode === "qa" ? "Ask" : "Generate"}
          </button>
        </div>
      </form>
    </section>
  );
}