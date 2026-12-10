"use client";

import React from "react";
import { RagChatMessage } from "../types/document";

const MODE_BADGE_LABELS: Record<string, string> = {
  qa: "Q&A",
  quick_summary: "Quick Summary",
  detailed_notes: "Detailed Notes",
  important_concepts: "Important Concepts",
  exam_revision: "Exam Revision",
  chapter_summary: "Section Summary",
};

const STYLE_BADGE_LABELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  example_based: "Example-Based",
  analogy_based: "Analogy-Based",
};

function cleanMathNotation(text: string): string {
  return text
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1 / $2")
    .replace(/_\{([^}]+)\}/g, "_$1")
    .replace(/\^\{([^}]+)\}/g, "^$1")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\approx/g, "≈")
    .replace(/\\leq/g, "≤")
    .replace(/\\geq/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\(?:rightarrow|to)/g, "→")
    .replace(/\\\(|\\\)|\\\[|\\\]|\$\$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const cleaned = cleanMathNotation(text);
  const tokens = cleaned.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);

  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return (
        <em key={idx} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function FormattedAnswer({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    elements.push(
      <ul
        key={`${keyPrefix}-ul`}
        className="my-2 list-disc space-y-1.5 pl-5 text-slate-700"
      >
        {bulletBuffer.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineFormatting(item)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();

    // Skip redundant inline Source lines since clean badges render below
    if (/^\*?Source:\s*.+\*?$/i.test(trimmed)) {
      return;
    }

    // Horizontal rules (--- or ***)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushBullets(`line-${index}`);
      elements.push(<hr key={`hr-${index}`} className="my-3 border-slate-200/80" />);
      return;
    }

    // Bullet points (- item or * item)
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1]);
      return;
    }

    flushBullets(`line-${index}`);

    if (!trimmed) {
      return;
    }

    // Markdown headings (#, ##, ###)
    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const headingText = headingMatch[1].replace(/\*\*/g, "");
      elements.push(
        <h4
          key={`h-${index}`}
          className="mt-3.5 mb-1 text-sm font-bold text-slate-900 first:mt-0"
        >
          {cleanMathNotation(headingText)}
        </h4>
      );
      return;
    }

    // Standalone bold title line (e.g., **Proof of Stake (PoS)**)
    const standaloneBoldMatch = trimmed.match(/^\*\*([^*]+)\*\*$/);
    if (standaloneBoldMatch) {
      elements.push(
        <p
          key={`title-${index}`}
          className="mt-2.5 mb-1 text-sm font-bold text-slate-900 first:mt-0"
        >
          {cleanMathNotation(standaloneBoldMatch[1])}
        </p>
      );
      return;
    }

    // Formula line (starts with \( or \[)
    if (/^(\\\(|\\\[)/.test(trimmed)) {
      elements.push(
        <div
          key={`math-${index}`}
          className="my-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-medium text-slate-800"
        >
          {cleanMathNotation(trimmed)}
        </div>
      );
      return;
    }

    // Standard paragraph
    elements.push(
      <p key={`p-${index}`} className="my-1.5 leading-relaxed text-slate-800 first:mt-0">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });

  flushBullets("end");

  return <div className="text-sm">{elements}</div>;
}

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

  const modeLabel = message.mode ? MODE_BADGE_LABELS[message.mode] : null;
  const styleLabel = message.style ? STYLE_BADGE_LABELS[message.style] : null;

  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[90%] rounded-2xl rounded-bl-sm border px-4 py-3.5 text-sm shadow-sm ${
          message.isError
            ? "border-rose-200 bg-rose-50 text-rose-800"
            : "border-slate-200 bg-slate-50 text-slate-800"
        }`}
      >
        {(modeLabel || styleLabel) && !message.isError && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {modeLabel && (
              <span className="rounded-md bg-indigo-100/80 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                {modeLabel}
              </span>
            )}
            {styleLabel && (
              <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {styleLabel}
              </span>
            )}
          </div>
        )}

        {message.isError ? (
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : (
          <FormattedAnswer content={message.content} />
        )}

        {message.sources && message.sources.length > 0 && (
          <div className="mt-3 border-t border-slate-200/80 pt-2.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Sources
            </p>
            <div className="flex flex-wrap gap-1.5">
              {message.sources.map((src, idx) => (
                <span
                  key={`${src.document_id}-${idx}`}
                  className="inline-flex items-center rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700"
                >
                  {src.filename}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}