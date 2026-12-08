"use client";

import dynamic from "next/dynamic";
import type {
  DocumentEditorData,
  DocumentList,
} from "@/lib/entities/documents.type";
import type { AuthUser } from "@/lib/entities/auth.type";

const DocumentEditor = dynamic(
  () =>
    import("./DocumentEditor").then((module) => module.DocumentEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-screen items-center justify-center bg-surface text-on-surface-muted">
        Loading editor...
      </div>
    ),
  },
);

export function DocumentEditorLoader({
  document,
  documents,
  currentUser,
}: {
  document: DocumentEditorData;
  documents: DocumentList;
  currentUser: AuthUser;
}) {
  return (
    <DocumentEditor
      initialDocument={document}
      documents={documents}
      currentUser={currentUser}
    />
  );
}
