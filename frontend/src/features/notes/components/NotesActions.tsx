"use client";

import { useState } from "react";
import { NotesGenerateResponse } from "../types/notes";

interface NotesActionsProps {
  notes: NotesGenerateResponse;
  onRegenerate: () => Promise<void>;
  isLoading: boolean;
}

export default function NotesActions({
  notes,
  onRegenerate,
  isLoading,
}: NotesActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const formatted = [
      `# ${notes.title}`,
      "",
      notes.introduction,
      "",
      ...notes.sections.flatMap((s, idx) => [
        `## ${idx + 1}. ${s.heading}`,
        s.content,
        "",
      ]),
      "## Key Takeaways",
      ...notes.key_takeaways.map((item) => `- ${item}`),
      "",
      "## Conclusion",
      notes.conclusion,
    ].join("\n");

    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleCopy}
        disabled={isLoading}
        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
      >
        {copied ? "Copied!" : "Copy Notes"}
      </button>
      <button
        type="button"
        onClick={onRegenerate}
        disabled={isLoading}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition"
      >
        {isLoading ? (
          <>
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Regenerating...
          </>
        ) : (
          "Regenerate"
        )}
      </button>
    </div>
  );
}