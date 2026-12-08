import { NotesSection as NotesSectionType } from "../types/notes";

interface NotesSectionProps {
  index: number;
  section: NotesSectionType;
}

export default function NotesSection({ index, section }: NotesSectionProps) {
  const lines = section.content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section className="space-y-2 border-b border-slate-100 pb-5 last:border-b-0 last:pb-0">
      <h3 className="text-lg font-semibold text-slate-900">
        {index + 1}. {section.heading}
      </h3>
      <div className="space-y-2 text-sm sm:text-base leading-relaxed text-slate-700">
        {lines.map((line, i) => {
          const isBullet = line.startsWith("- ") || line.startsWith("* ");
          if (isBullet) {
            return (
              <div key={i} className="flex items-start gap-2 pl-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{line.slice(2)}</span>
              </div>
            );
          }
          return <p key={i}>{line}</p>;
        })}
      </div>
    </section>
  );
}