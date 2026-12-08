"use client";

import Link from "next/link";
import { UserAvatar } from "@/components/atoms/UserAvatar/UserAvatar";
import { signOutAction } from "@/lib/domain/actions/auth.actions";
import type { AuthUser } from "@/lib/entities/auth.type";
import type { DocumentList, DocumentListItem } from "@/lib/entities/documents.type";
import { formatActivityTime } from "@/lib/entities/documents.type";
import { useDocumentsWorkspace } from "./documentsWorkspace.hooks";

type DocumentsWorkspaceProps = {
  initialDocuments: DocumentList;
  currentUser: AuthUser;
};

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function DocumentGrid({
  documents,
  emptyMessage,
}: {
  documents: DocumentListItem[];
  emptyMessage: string;
}) {
  if (documents.length === 0) {
    return (
      <div className="rounded border border-outline-variant bg-surface-container-lowest px-6 py-10 text-center">
        <p className="text-sm text-on-surface-muted">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {documents.map((document) => (
        <Link
          href={`/documents/${document.id}`}
          prefetch={false}
          key={document.id}
          className="group rounded border border-outline-variant bg-surface-container-lowest p-5 shadow-sm transition hover:bg-surface-container-low"
        >
          <div className="mb-8 flex items-start justify-between gap-4">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-primary/10 text-primary">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M7 3.5h7l4 4V20H7z" />
                <path d="M14 3.5V8h4M10 12h5M10 15.5h5" />
              </svg>
            </div>
            <span className="rounded-full bg-surface-container-low px-2.5 py-1 text-xs font-medium text-on-surface-muted">
              {document.access === "owned" ? "Owner" : "Shared"}
            </span>
          </div>
          <h3 className="truncate text-base font-semibold text-on-surface group-hover:text-primary">
            {document.title}
          </h3>
          <p className="mt-2 text-sm text-on-surface-muted">
            {document.lastEditedBy
              ? `Edited by ${document.lastEditedBy.name} · ${formatActivityTime(document.updatedAt)}`
              : `Updated ${formatUpdatedAt(document.updatedAt)}`}
          </p>
        </Link>
      ))}
    </div>
  );
}

export function DocumentsWorkspace({
  initialDocuments,
  currentUser,
}: DocumentsWorkspaceProps) {
  const {
    documents,
    error,
    isBusy,
    isCreating,
    isImporting,
    fileInputRef,
    createDocument,
    chooseFile,
    importDocument,
  } = useDocumentsWorkspace(initialDocuments);

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-primary text-on-primary">
              <svg
                viewBox="0 0 24 24"
                className="h-[18px] w-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M7 3.5h7l4 4V20H7z" />
                <path d="M14 3.5V8h4M10 12h5M10 15.5h5" />
              </svg>
            </div>
            <span className="text-base font-semibold text-on-surface">
              DocuLab
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <UserAvatar name={currentUser.name} image={currentUser.image} />
            <span className="hidden text-sm font-medium text-on-surface sm:inline">
              {currentUser.name}
            </span>
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-12">
        <header className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="mb-3 inline-flex rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface-muted">
              Native DOCX workspace
            </span>
            <h1 className="font-display text-[40px] font-semibold leading-[48px] tracking-[-0.5px] text-on-surface">
              Your shared team docs
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-on-surface-muted">
              Draft, import, and collaborate without flattening your document
              formatting.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(event) => void importDocument(event.target.files?.[0])}
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low disabled:opacity-60"
                onClick={chooseFile}
                disabled={isBusy}
                aria-describedby="import-requirements"
              >
                {isImporting ? "Importing..." : "Import .docx"}
              </button>
              <button
                type="button"
                className="rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-container disabled:opacity-60"
                onClick={() => void createDocument()}
                disabled={isBusy}
              >
                {isCreating ? "Creating..." : "New document"}
              </button>
            </div>
            <p id="import-requirements" className="mt-2 text-sm text-on-surface-muted">
              Only .docx files up to 10 MB are supported.
            </p>
          </div>
        </header>

        {error ? (
          <div
            role="alert"
            className="mb-8 rounded border border-outline-variant bg-secondary-container px-4 py-3 text-sm font-medium text-on-surface"
          >
            {error}
          </div>
        ) : null}

        <section className="mb-12">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-display text-[28px] font-semibold leading-9">
              Owned by you
            </h2>
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-xs font-medium text-on-surface-muted">
              {documents.owned.length}
            </span>
          </div>
          <DocumentGrid
            documents={documents.owned}
            emptyMessage="Create a document or import a DOCX file to get started."
          />
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-display text-[28px] font-semibold leading-9">
              Shared with you
            </h2>
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-xs font-medium text-on-surface-muted">
              {documents.shared.length}
            </span>
          </div>
          <DocumentGrid
            documents={documents.shared}
            emptyMessage="Documents shared with your account will appear here."
          />
        </section>
      </main>
    </div>
  );
}
