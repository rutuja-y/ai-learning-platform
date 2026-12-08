"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  NoteDetail,
  NotesSection,
  NoteUpdateRequest,
} from "../types/notes";

interface NotesEditorProps {
  note: NoteDetail;
  onSave: (payload: NoteUpdateRequest) => Promise<void>;
  isSaving: boolean;
  error: string | null;
}

export default function NotesEditor({
  note,
  onSave,
  isSaving,
  error,
}: NotesEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [topic, setTopic] = useState(note.topic);
  const [introduction, setIntroduction] = useState(note.introduction);
  const [sections, setSections] = useState<NotesSection[]>(
    note.sections.map((s) => ({ ...s }))
  );
  const [keyTakeaways, setKeyTakeaways] = useState<string[]>([
    ...note.key_takeaways,
  ]);
  const [conclusion, setConclusion] = useState(note.conclusion);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSectionChange = (
    index: number,
    field: keyof NotesSection,
    value: string
  ) => {
    setSections((prev) =>
      prev.map((sec, idx) => (idx === index ? { ...sec, [field]: value } : sec))
    );
  };

  const handleAddSection = () => {
    setSections((prev) => [...prev, { heading: "", content: "" }]);
  };

  const handleRemoveSection = (index: number) => {
    if (sections.length <= 1) return;
    setSections((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleTakeawayChange = (index: number, value: string) => {
    setKeyTakeaways((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleAddTakeaway = () => {
    setKeyTakeaways((prev) => [...prev, ""]);
  };

  const handleRemoveTakeaway = (index: number) => {
    if (keyTakeaways.length <= 1) return;
    setKeyTakeaways((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const cleanedTitle = title.trim();
    const cleanedTopic = topic.trim();
    const cleanedIntro = introduction.trim();
    const cleanedConclusion = conclusion.trim();
    const cleanedSections = sections
      .map((s) => ({ heading: s.heading.trim(), content: s.content.trim() }))
      .filter((s) => s.heading && s.content);
    const cleanedTakeaways = keyTakeaways
      .map((t) => t.trim())
      .filter(Boolean);

    if (!cleanedTitle || cleanedTopic.length < 2 || !cleanedIntro || !cleanedConclusion) {
      setValidationError("Title, topic (min 2 chars), introduction, and conclusion are required.");
      return;
    }

    if (cleanedSections.length === 0) {
      setValidationError("At least one complete section (heading and content) is required.");
      return;
    }

    if (cleanedTakeaways.length === 0) {
      setValidationError("At least one key takeaway is required.");
      return;
    }

    await onSave({
      title: cleanedTitle,
      topic: cleanedTopic,
      introduction: cleanedIntro,
      sections: cleanedSections,
      key_takeaways: cleanedTakeaways,
      conclusion: cleanedConclusion,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Study Note</h1>
          <p className="mt-1 text-sm text-slate-500">
            Refine headings, explanations, or key takeaways and save directly to your library.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href={`/notes/${note.id}`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {isSaving ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </button>
        </div>
      </div>

      {(validationError || error) && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {validationError || error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {/* Title & Topic */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Note Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Topic
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              required
            />
          </div>
        </div>

        {/* Introduction */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Introduction
          </label>
          <textarea
            rows={3}
            value={introduction}
            onChange={(e) => setIntroduction(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            required
          />
        </div>

        {/* Sections */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Sections ({sections.length})
            </label>
            <button
              type="button"
              onClick={handleAddSection}
              className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              + Add Section
            </button>
          </div>

          {sections.map((section, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-600">
                  Section {idx + 1}
                </span>
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSection(idx)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              <input
                type="text"
                value={section.heading}
                onChange={(e) =>
                  handleSectionChange(idx, "heading", e.target.value)
                }
                placeholder="Section heading"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                required
              />

              <textarea
                rows={4}
                value={section.content}
                onChange={(e) =>
                  handleSectionChange(idx, "content", e.target.value)
                }
                placeholder="Section content..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none"
                required
              />
            </div>
          ))}
        </div>

        {/* Key Takeaways */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Key Takeaways ({keyTakeaways.length})
            </label>
            <button
              type="button"
              onClick={handleAddTakeaway}
              className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              + Add Takeaway
            </button>
          </div>

          {keyTakeaways.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => handleTakeawayChange(idx, e.target.value)}
                placeholder={`Takeaway #${idx + 1}`}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                required
              />
              {keyTakeaways.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveTakeaway(idx)}
                  className="rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Conclusion */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Conclusion
          </label>
          <textarea
            rows={3}
            value={conclusion}
            onChange={(e) => setConclusion(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            required
          />
        </div>
      </div>
    </form>
  );
}