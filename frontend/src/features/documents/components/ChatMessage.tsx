"use client";

import { RagChatMessage } from "../types/document";

export function ChatMessage({ message }: { message: RagChatMessage }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-3 text-sm text-white shadow-sm">
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[90%] rounded-2xl rounded-bl-sm border px-4 py-3.5 text-sm shadow-sm ${
          message.isError
            ? "border-rose-200 bg-rose-50 text-rose-800"
            : "border-slate-200 bg-slate-50 text-slate-800"
        }`}
      >
        <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>

        {message.sources && message.sources.length > 0 && (
          <div className="mt-3 border-t border-slate-200/80 pt-2.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Sources
            </p>
            <div className="flex flex-wrap gap-1.5">
              {message.sources.map((src, idx) => (
                <span
                  key={`${src.document_id}-${src.page_number}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700"
                >
                  <span>{src.filename}</span>
                  <span className="text-indigo-400">&middot;</span>
                  <span>Page {src.page_number}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}