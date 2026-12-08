"use client";

import { FormEvent, useState } from "react";
import {
  DifficultyLevel,
  NotesGenerateRequest,
  NotesLength,
  NotesPurpose,
} from "../types/notes";

interface NotesFormProps {
  onSubmit: (request: NotesGenerateRequest) => Promise<void>;
  isLoading: boolean;
  initialValues?: NotesGenerateRequest;
}

const DIFFICULTY_OPTIONS: { value: DifficultyLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const LENGTH_OPTIONS: {
  value: NotesLength;
  label: string;
  description: string;
}[] = [
  { value: "short", label: "Short", description: "Key points only" },
  { value: "medium", label: "Medium", description: "Balanced explanation" },
  { value: "detailed", label: "Detailed", description: "In-depth notes" },
];

const PURPOSE_OPTIONS: { value: NotesPurpose; label: string }[] = [
  { value: "exam_preparation", label: "Exam Preparation" },
  {
    value: "conceptual_understanding",
    label: "Conceptual Understanding",
  },
  { value: "quick_revision", label: "Quick Revision" },
];

export default function NotesForm({
  onSubmit,
  isLoading,
  initialValues,
}: NotesFormProps) {
  const [topic, setTopic] = useState(initialValues?.topic ?? "");
  const [level, setLevel] = useState<DifficultyLevel>(
    initialValues?.level ?? "beginner"
  );
  const [length, setLength] = useState<NotesLength>(
    initialValues?.length ?? "medium"
  );
  const [purpose, setPurpose] = useState<NotesPurpose>(
    initialValues?.purpose ?? "exam_preparation"
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedTopic = topic.trim();

    if (trimmedTopic.length < 2) {
      setValidationError(
        "Please enter a study topic with at least 2 characters."
      );
      return;
    }

    if (trimmedTopic.length > 200) {
      setValidationError("Topic must be 200 characters or fewer.");
      return;
    }

    setValidationError(null);
    await onSubmit({
      topic: trimmedTopic,
      level,
      length,
      purpose,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
    >
      {/* Topic Input */}
      <div>
        <label
          htmlFor="topic"
          className="block text-sm font-medium text-slate-800 mb-1.5"
        >
          Study Topic <span className="text-red-500">*</span>
        </label>
        <input
          id="topic"
          type="text"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            if (validationError) setValidationError(null);
          }}
          placeholder="e.g., Machine Learning, Operating Systems, Photosynthesis"
          disabled={isLoading}
          maxLength={200}
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:bg-slate-50 disabled:text-slate-500"
        />
        {validationError && (
          <p className="mt-1.5 text-xs font-medium text-red-600">
            {validationError}
          </p>
        )}
      </div>

      {/* Knowledge Level */}
      <div>
        <label className="block text-sm font-medium text-slate-800 mb-2">
          Knowledge Level
        </label>
        <div className="grid grid-cols-3 gap-2">
          {DIFFICULTY_OPTIONS.map((option) => {
            const active = level === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={isLoading}
                onClick={() => setLevel(option.value)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                } disabled:opacity-60`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes Length */}
      <div>
        <label className="block text-sm font-medium text-slate-800 mb-2">
          Notes Length
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {LENGTH_OPTIONS.map((option) => {
            const active = length === option.value;
            return (
              <label
                key={option.value}
                className={`cursor-pointer rounded-lg border p-3 transition ${
                  active
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                    : "border-slate-200 bg-white hover:border-slate-300"
                } ${isLoading ? "pointer-events-none opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="notes-length"
                  value={option.value}
                  checked={active}
                  onChange={() => setLength(option.value)}
                  disabled={isLoading}
                  className="sr-only"
                />
                <div className="text-sm font-semibold text-slate-900">
                  {option.label}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {option.description}
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Purpose */}
      <div>
        <label
          htmlFor="purpose"
          className="block text-sm font-medium text-slate-800 mb-1.5"
        >
          Purpose
        </label>
        <select
          id="purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value as NotesPurpose)}
          disabled={isLoading}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:bg-slate-50"
        >
          {PURPOSE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 transition"
      >
        {isLoading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Generating Notes...
          </>
        ) : (
          "Generate Notes"
        )}
      </button>
    </form>
  );
}