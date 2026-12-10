"use client";

import React, { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { Workspace } from "../types/document";

interface WorkspaceBarProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  isLoading: boolean;
  onSelectWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: (title: string) => Promise<Workspace>;
  onRenameWorkspace: (workspaceId: string, title: string) => Promise<Workspace>;
  onDeleteWorkspace: (workspaceId: string) => Promise<void>;
}

export function WorkspaceBar({
  workspaces,
  activeWorkspace,
  isLoading,
  onSelectWorkspace,
  onCreateWorkspace,
  onRenameWorkspace,
  onDeleteWorkspace,
}: WorkspaceBarProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameTitle, setRenameTitle] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed || isBusy) return;

    setIsBusy(true);
    setError(null);
    try {
      await onCreateWorkspace(trimmed);
      setNewTitle("");
      setIsCreating(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create workspace.");
    } finally {
      setIsBusy(false);
    }
  };

  const startRename = () => {
    if (!activeWorkspace) return;
    setRenameTitle(activeWorkspace.title);
    setIsRenaming(true);
    setIsCreating(false);
    setError(null);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !renameTitle.trim() || isBusy) return;

    setIsBusy(true);
    setError(null);
    try {
      await onRenameWorkspace(activeWorkspace.id, renameTitle.trim());
      setIsRenaming(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to rename workspace.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!activeWorkspace || isBusy) return;
    const confirmed = window.confirm(
      `Delete workspace "${activeWorkspace.title}"? This will permanently delete all files and chat history in this workspace.`
    );
    if (!confirmed) return;

    setIsBusy(true);
    setError(null);
    try {
      await onDeleteWorkspace(activeWorkspace.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete workspace.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Workspace selector */}
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="workspace-select"
            className="text-xs font-bold uppercase tracking-wide text-slate-500"
          >
            Study Workspace
          </label>

          {isLoading ? (
            <div className="h-9 w-52 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <select
              id="workspace-select"
              value={activeWorkspace?.id ?? ""}
              onChange={(e) => {
                setIsCreating(false);
                setIsRenaming(false);
                setError(null);
                onSelectWorkspace(e.target.value);
              }}
              disabled={isBusy}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.title} ({ws.document_count}/{ws.max_documents} files)
                </option>
              ))}
            </select>
          )}

          {activeWorkspace && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              {activeWorkspace.document_count} / {activeWorkspace.max_documents} files used
            </span>
          )}
        </div>

        {/* Right: Workspace actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsCreating((prev) => !prev);
              setIsRenaming(false);
              setError(null);
            }}
            disabled={isBusy}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            + New Workspace
          </button>

          {activeWorkspace && (
            <>
              <button
                type="button"
                onClick={startRename}
                disabled={isBusy}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Rename
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isBusy}
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {/* Inline Create Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Operating Systems - Unit 3"
            maxLength={150}
            autoFocus
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isBusy || !newTitle.trim()}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isBusy ? "Creating..." : "Create"}
          </button>
          <button
            type="button"
            onClick={() => setIsCreating(false)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Inline Rename Form */}
      {isRenaming && (
        <form
          onSubmit={handleRenameSubmit}
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
        >
          <input
            type="text"
            value={renameTitle}
            onChange={(e) => setRenameTitle(e.target.value)}
            maxLength={150}
            autoFocus
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isBusy || !renameTitle.trim()}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isBusy ? "Saving..." : "Save Name"}
          </button>
          <button
            type="button"
            onClick={() => setIsRenaming(false)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
        </form>
      )}

      {error && (
        <p className="mt-2.5 text-xs font-medium text-rose-600">{error}</p>
      )}
    </div>
  );
}