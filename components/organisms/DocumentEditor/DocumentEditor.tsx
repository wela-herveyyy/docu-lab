"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DocxEditor, useFonts } from "@docx-editor.dev/react";
import { packagedFonts } from "@docx-editor.dev/fonts";
import { UserAvatar } from "@/components/atoms/UserAvatar/UserAvatar";
import { signOutAction } from "@/lib/domain/actions/auth.actions";
import type { AuthUser } from "@/lib/entities/auth.type";
import type {
  DocumentEditorData,
  DocumentList,
} from "@/lib/entities/documents.type";
import { formatActivityTime } from "@/lib/entities/documents.type";
import { useDocumentEditor } from "./documentEditor.hooks";

type DocumentEditorProps = {
  initialDocument: DocumentEditorData;
  documents: DocumentList;
  currentUser: AuthUser;
};

const PACKAGED_FONTS = packagedFonts();

function BrandMark() {
  return (
    <div className="flex items-center gap-2">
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
      <span className="text-base font-semibold text-on-surface">DocuLab</span>
    </div>
  );
}

function saveStatusLabel(status: string) {
  if (status === "loading") return "Loading";
  if (status === "saving") return "Saving";
  if (status === "dirty") return "Unsaved changes";
  if (status === "error") return "Save error";
  return "Saved just now";
}

function DocumentRail({
  currentId,
  currentTitle,
  documents,
}: {
  currentId: string;
  currentTitle: string;
  documents: DocumentList;
}) {
  const sections = [
    { title: "Owned by you", items: documents.owned },
    { title: "Shared with you", items: documents.shared },
  ];

  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r border-outline-variant bg-surface-container-low p-4 lg:flex">
      <Link
        href="/documents"
        prefetch={false}
        className="inline-flex items-center justify-center rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
      >
        All documents
      </Link>

      {sections.map((section) => (
        <section key={section.title} aria-label={section.title}>
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-xs font-medium text-on-surface-muted">
              {section.title}
            </h2>
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-xs text-on-surface-muted">
              {section.items.length}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {section.items.length === 0 ? (
              <p className="px-2 py-2 text-xs text-on-surface-muted">
                No documents yet.
              </p>
            ) : (
              section.items.map((item) => (
                <Link
                  href={`/documents/${item.id}`}
                  prefetch={false}
                  key={item.id}
                  className={`rounded px-2.5 py-2 transition ${
                    item.id === currentId
                      ? "border border-outline-variant bg-surface-container-lowest text-on-surface shadow-sm"
                      : "border border-transparent text-on-surface-muted hover:bg-surface-container-high hover:text-on-surface"
                  }`}
                >
                  <span className="block truncate text-sm">
                    {item.id === currentId ? currentTitle : item.title}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-xs text-on-surface-muted">
                    {item.access === "owned" ? "Owner" : "Shared · Editor"}
                  </span>
                </Link>
              ))
            )}
          </div>
        </section>
      ))}
    </aside>
  );
}

export function DocumentEditor({
  initialDocument,
  documents,
  currentUser,
}: DocumentEditorProps) {
  const fonts = useFonts(PACKAGED_FONTS);
  const shareDialogRef = useRef<HTMLDialogElement>(null);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const {
    editorRef,
    content,
    title,
    revision,
    shares,
    activities,
    lastEditedBy,
    remoteActivity,
    activityConnection,
    shareEmail,
    saveStatus,
    isRenaming,
    isSharing,
    error,
    setTitle,
    setShareEmail,
    onChange,
    persist,
    rename,
    share,
    revoke,
    download,
    reloadLatest,
  } = useDocumentEditor(initialDocument, currentUser.id);

  const isSaved = saveStatus === "saved";

  useEffect(() => {
    if (!isActivityOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsActivityOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isActivityOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant bg-surface-container-lowest px-6 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Link href="/documents" aria-label="DocuLab documents">
            <BrandMark />
          </Link>
          <span className="hidden h-6 w-px bg-outline-variant sm:block" />
          <div className="flex min-w-0 items-center gap-2">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => void rename()}
              aria-label="Document title"
              disabled={!initialDocument.canManage}
              className="min-w-0 w-72 rounded border border-transparent bg-transparent px-2 py-1.5 text-base font-semibold text-on-surface outline-none hover:border-outline-variant focus:border-primary focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 disabled:cursor-default"
            />
            <span className="hidden shrink-0 rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface-muted sm:inline-flex">
              {initialDocument.access === "owned"
                ? "Owned by you"
                : "Shared · Editor"}
            </span>
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 font-mono text-xs text-on-surface-muted xl:inline-flex">
            <span
              className={`h-2 w-2 rounded-full ${
                isSaved ? "bg-secondary" : saveStatus === "error" ? "bg-tertiary" : "bg-primary"
              }`}
            />
            {saveStatusLabel(saveStatus)}
            {isRenaming ? " · renaming" : ""}
            {isSaved ? ` · r${revision}` : ""}
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 font-mono text-xs text-on-surface-muted 2xl:inline-flex">
            <span
              className={`h-2 w-2 rounded-full ${
                activityConnection === "live"
                  ? "bg-secondary"
                  : "bg-primary"
              }`}
            />
            {activityConnection === "live" ? "Live" : "Reconnecting"}
          </span>
          {lastEditedBy ? (
            <span className="hidden items-center gap-1.5 text-xs text-on-surface-muted 2xl:inline-flex">
              <UserAvatar
                name={lastEditedBy.name}
                image={lastEditedBy.image}
              />
              Edited by {lastEditedBy.name}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low disabled:opacity-60"
            onClick={() => void download()}
            disabled={!content}
          >
            Download
          </button>
          <button
            type="button"
            className="rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low disabled:opacity-60"
            onClick={() => void persist()}
            disabled={!content || saveStatus === "saving"}
          >
            Save
          </button>
          <button
            type="button"
            className="rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
            onClick={() => setIsActivityOpen(true)}
          >
            Activity
          </button>
          {initialDocument.canManage ? (
            <button
              type="button"
              className="rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-container"
              onClick={() => shareDialogRef.current?.showModal()}
            >
              Share
            </button>
          ) : null}
          <div className="ml-1 flex items-center gap-2 border-l border-outline-variant pl-3">
            <UserAvatar name={currentUser.name} image={currentUser.image} />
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

      {error ? (
        <div
          role="alert"
          className="border-b border-outline-variant bg-secondary-container px-6 py-3 text-sm font-medium text-on-surface"
        >
          {error}
        </div>
      ) : null}

      {remoteActivity ? (
        <div className="flex items-center justify-between gap-4 border-b border-outline-variant bg-secondary-container px-6 py-3 text-sm text-on-surface">
          <span>
            {remoteActivity.actorName} saved revision {remoteActivity.revision}{" "}
            {formatActivityTime(remoteActivity.createdAt)}. Reload to view the
            latest content.
          </span>
          <button
            type="button"
            className="shrink-0 rounded bg-secondary px-3 py-1.5 text-xs font-semibold text-on-secondary"
            onClick={() => void reloadLatest()}
            disabled={saveStatus === "loading" || saveStatus === "saving"}
          >
            Reload latest
          </button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <DocumentRail
          currentId={initialDocument.id}
          currentTitle={title}
          documents={documents}
        />

        <main className="min-w-0 flex-1 bg-surface p-3 sm:p-8">
          <div className="mx-auto h-[calc(100vh-6.5rem)] min-h-[620px] max-w-5xl overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm">
            {content ? (
              <DocxEditor
                ref={editorRef}
                document={content}
                mode="edit"
                colorMode="light"
                author="DocuLab"
                title={title}
                fonts={fonts}
                navigation={false}
                onChange={onChange}
                onSave={() => void persist()}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-on-surface-muted">
                Loading document...
              </div>
            )}
          </div>
        </main>
      </div>

      <dialog
        ref={shareDialogRef}
        aria-labelledby="share-title"
        className="w-full max-w-md rounded-md border border-outline-variant bg-surface-container-lowest p-6 text-on-surface shadow-xl backdrop:bg-on-surface/40"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="share-title" className="text-xl font-semibold">
              Share document
            </h2>
            <p className="mt-1 text-sm text-on-surface-muted">
              Grant a registered teammate editor access.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close sharing dialog"
            className="flex h-8 w-8 items-center justify-center rounded text-on-surface-muted hover:bg-surface-container-low"
            onClick={() => shareDialogRef.current?.close()}
          >
            ×
          </button>
        </div>

        <form
          className="mt-5 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void share();
          }}
        >
          <input
            type="email"
            value={shareEmail}
            onChange={(event) => setShareEmail(event.target.value)}
            placeholder="teammate@company.com"
            required
            className="min-w-0 flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="submit"
            disabled={isSharing || !shareEmail.trim()}
            className="rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-60"
          >
            {isSharing ? "Adding..." : "Add"}
          </button>
        </form>

        <div className="mt-6 border-t border-outline-variant pt-4">
          <p className="mb-3 text-xs font-medium text-on-surface-muted">
            People with access
          </p>
          <div className="space-y-2">
            {shares.length === 0 ? (
              <p className="rounded bg-surface-container-low p-3 text-sm text-on-surface-muted">
                No collaborators yet.
              </p>
            ) : (
              shares.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded bg-surface-container-low p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="truncate text-xs text-on-surface-muted">
                      {item.email} · Editor
                    </p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-xs font-semibold text-tertiary"
                    onClick={() => void revoke(item)}
                  >
                    Revoke
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            className="rounded border border-outline-variant px-4 py-2 text-sm font-semibold"
            onClick={() => shareDialogRef.current?.close()}
          >
            Done
          </button>
        </div>
      </dialog>

      <button
        type="button"
        aria-label="Close activity sidebar"
        tabIndex={isActivityOpen ? 0 : -1}
        className={`fixed inset-0 z-40 bg-on-surface/30 transition-opacity duration-300 ${
          isActivityOpen
            ? "visible opacity-100"
            : "invisible pointer-events-none opacity-0"
        }`}
        onClick={() => setIsActivityOpen(false)}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-hidden={!isActivityOpen}
        aria-labelledby="activity-title"
        className={`fixed right-0 top-0 z-50 flex h-screen w-full max-w-md transform flex-col border-l border-outline-variant bg-surface-container-lowest p-6 text-on-surface shadow-xl transition-transform duration-300 ease-out ${
          isActivityOpen
            ? "visible translate-x-0"
            : "invisible pointer-events-none translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="activity-title" className="text-xl font-semibold">
              Edit activity
            </h2>
            <p className="mt-1 text-sm text-on-surface-muted">
              Save events for this document.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close activity dialog"
            className="flex h-8 w-8 items-center justify-center rounded text-on-surface-muted hover:bg-surface-container-low"
            onClick={() => setIsActivityOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="mt-5 flex-1 space-y-2 overflow-y-auto">
          {activities.length === 0 ? (
            <p className="rounded bg-surface-container-low p-4 text-sm text-on-surface-muted">
              No saved edits yet.
            </p>
          ) : (
            activities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 rounded bg-surface-container-low p-3"
              >
                <UserAvatar
                  name={activity.actorName}
                  image={activity.actorImage}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-semibold">
                      {activity.actorId === currentUser.id
                        ? "You"
                        : activity.actorName}
                    </span>{" "}
                    saved the document
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-on-surface-muted">
                    Revision {activity.revision} ·{" "}
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(activity.createdAt))}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-on-surface-muted">
                  {formatActivityTime(activity.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex justify-between gap-3 text-xs text-on-surface-muted">
          <span>
            {activityConnection === "live"
              ? "Live updates connected"
              : "Reconnecting to live updates"}
          </span>
          <button
            type="button"
            className="font-semibold text-primary"
            onClick={() => setIsActivityOpen(false)}
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
