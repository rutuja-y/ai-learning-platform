"use client";

import { DocumentStatus } from "../types/document";

const STATUS_STYLES: Record<
  DocumentStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  uploaded: {
    label: "Uploaded",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    dotClass: "bg-slate-500",
  },
  processing: {
    label: "Processing",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
    dotClass: "bg-amber-500 animate-pulse",
  },
  completed: {
    label: "Completed",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dotClass: "bg-emerald-500",
  },
  failed: {
    label: "Failed",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    dotClass: "bg-rose-500",
  },
};

export function ProcessingStatus({ status }: { status: DocumentStatus }) {
  const config = STATUS_STYLES[status] ?? STATUS_STYLES.uploaded;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dotClass}`} />
      {config.label}
    </span>
  );
}