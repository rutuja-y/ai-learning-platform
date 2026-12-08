"use client";

import React, { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { documentService } from "../services/documentService";
import { RagChatMessage, StudyDocument } from "../types/document";
import { ChatMessage } from "./ChatMessage";

interface DocumentChatProps {
  documents: StudyDocument[];
  selectedDocIds: string[];
}

export function DocumentChat({ documents, selectedDocIds }: DocumentChatProps) {
  const [messages, setMessages] = useState<RagChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isAsking, setIsAsking] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const completedDocuments = documents.filter((doc) => doc.status === "completed");
  const hasQueryableDocs = completedDocuments.length > 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAsking]);

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isAsking || !hasQueryableDocs) return;

    const userMsg: RagChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setIsAsking(true);

    try {
      const response = await documentService.askQuestion({
        question: trimmed,
        document_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined,
      });

      const assistantMsg: RagChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.answer,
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

  return (
    <section className="flex h-[640px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Ask your documents</h2>
          <p className="text-xs text-slate-500">
            {!hasQueryableDocs
              ? "Upload a PDF or Markdown document to start asking questions"
              : selectedDocIds.length > 0
                ? `Searching within ${selectedDocIds.length} selected document${
                    selectedDocIds.length > 1 ? "s" : ""
                  }`
                : `Searching across all ${completedDocuments.length} completed document${
                    completedDocuments.length > 1 ? "s" : ""
                  }`}
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            Clear chat
          </button>
        )}
      </div>

      {/* Messages area */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="max-w-sm space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Grounded Study Assistant
              </p>
              <p className="text-xs leading-relaxed text-slate-500">
                Ask concepts, definitions, or explanations from your uploaded notes.
                Answers include exact document and page references.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        )}

        {isAsking && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
              Searching your study material and generating answer...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input form */}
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
              hasQueryableDocs
                ? "e.g., Explain the concept of database normalization..."
                : "Upload a document first to ask questions..."
            }
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={!hasQueryableDocs || isAsking || !question.trim()}
            className="shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAsking ? "Asking..." : "Ask"}
          </button>
        </div>
      </form>
    </section>
  );
}