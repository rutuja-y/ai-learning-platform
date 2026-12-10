"use client";

import React, { useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { StudyDocument } from "../types/document";

interface DocumentUploadProps {
  workspaceId: string | null;
  currentFileCount: number;
  maxFiles?: number;
  onUpload: (file: File) => Promise<StudyDocument>;
}

const MAX_FILE_SIZE_MB = 15;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".pptx", ".md", ".txt"];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentUpload({
  workspaceId,
  currentFileCount,
  maxFiles = 3,
  onUpload,
}: DocumentUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isLimitReached = currentFileCount >= maxFiles;
  const isDisabled = !workspaceId || isUploading || isLimitReached;

  const validateAndSelectFile = (file: File | undefined) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!file) return;

    if (isLimitReached) {
      setErrorMessage(
        `Maximum ${maxFiles} files allowed per workspace. Delete a file or create a new workspace.`
      );
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setSelectedFile(null);
      setErrorMessage(
        "Unsupported file type. Allowed formats: PDF (.pdf), Word (.docx), PowerPoint (.pptx), Markdown (.md), or Text (.txt)."
      );
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setErrorMessage("Selected file is empty.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      setErrorMessage(
        `File exceeds the maximum allowed size of ${MAX_FILE_SIZE_MB} MB.`
      );
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(e.target.files?.[0]);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDisabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isDisabled) return;
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile || isDisabled) return;

    setIsUploading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const uploaded = await onUpload(selectedFile);
      setSuccessMessage(`"${uploaded.filename}" uploaded and indexed successfully.`);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Failed to upload and process document. Please try again.");
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Upload study material
          </h2>
          <p className="text-xs text-slate-500">
            PDF, DOCX, PPTX, Markdown, or Text up to {MAX_FILE_SIZE_MB} MB
          </p>
        </div>
        <span
          className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
            isLimitReached
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          {currentFileCount}/{maxFiles} files
        </span>
      </div>

      {isLimitReached ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-center">
          <p className="text-xs font-semibold text-amber-900">
            Workspace file limit reached ({maxFiles}/{maxFiles})
          </p>
          <p className="mt-1 text-xs text-amber-700">
            Delete an existing document below or create a new workspace to upload more files.
          </p>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isDisabled && fileInputRef.current?.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30"
          } ${isDisabled ? "pointer-events-none opacity-60" : ""}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.pptx,.md,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/markdown,text/plain"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
              />
            </svg>
          </div>

          <p className="text-sm font-semibold text-slate-700">
            Drag and drop your file here, or{" "}
            <span className="text-indigo-600 underline">browse</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Supports .pdf, .docx, .pptx, .md, and .txt
          </p>
        </div>
      )}

      {selectedFile && !isLimitReached && (
        <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
            {!isUploading && (
              <button
                type="button"
                onClick={clearSelection}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Remove
              </button>
            )}
          </div>

          {isUploading && (
            <div className="mt-2.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
                <div className="h-full w-2/3 animate-pulse rounded-full bg-indigo-600" />
              </div>
              <p className="mt-1 text-xs font-medium text-indigo-700">
                Extracting text, chunking, and indexing vectors...
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleUploadSubmit}
            disabled={isUploading}
            className="mt-3 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUploading ? "Uploading & Indexing..." : "Upload Document"}
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
          {successMessage}
        </div>
      )}
    </section>
  );
}