import { NotesGenerateResponse } from "../types/notes";
import NotesActions from "./NotesActions";
import NotesSection from "./NotesSection";

interface NotesDisplayProps {
  notes: NotesGenerateResponse;
  onRegenerate: () => Promise<void>;
  isLoading: boolean;
}

function formatLabel(value: string): string {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function NotesDisplay({
  notes,
  onRegenerate,
  isLoading,
}: NotesDisplayProps) {
  const { level, length, purpose } = notes.generation_parameters;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-700">
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5">
              {formatLabel(level)}
            </span>
            <span>·</span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5">
              {formatLabel(length)}
            </span>
            <span>·</span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5">
              {formatLabel(purpose)}
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {notes.title}
          </h2>
        </div>

        <NotesActions
          notes={notes}
          onRegenerate={onRegenerate}
          isLoading={isLoading}
        />
      </div>

      {/* Introduction */}
      <p className="text-sm sm:text-base leading-relaxed text-slate-700">
        {notes.introduction}
      </p>

      {/* Sections */}
      <div className="space-y-5">
        {notes.sections.map((section, index) => (
          <NotesSection key={index} index={index} section={section} />
        ))}
      </div>

      {/* Key Takeaways */}
      <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-5 space-y-2.5">
        <h3 className="text-base font-semibold text-indigo-950">
          Key Takeaways
        </h3>
        <ul className="space-y-1.5 text-sm text-indigo-950/90">
          {notes.key_takeaways.map((takeaway, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="font-bold text-indigo-600">•</span>
              <span>{takeaway}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Conclusion */}
      <div className="border-t border-slate-200 pt-4 space-y-1.5">
        <h3 className="text-base font-semibold text-slate-900">Conclusion</h3>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700">
          {notes.conclusion}
        </p>
      </div>
    </article>
  );
}