import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DocumentEditorLoader } from "@/components/organisms/DocumentEditor/DocumentEditorLoader";
import {
  getDocumentAction,
  getDocumentsAction,
} from "@/lib/domain/actions/documents.actions";
import { getSession } from "@/lib/domain/services/auth.service";

type DocumentPageProps = {
  params: Promise<{ documentId: string }>;
};

function DocumentFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface text-on-surface-muted">
      Loading document...
    </main>
  );
}

async function DocumentContent({ params }: DocumentPageProps) {
  await connection();

  const { documentId } = await params;
  const [result, documentsResult, session] = await Promise.all([
    getDocumentAction(documentId),
    getDocumentsAction(),
    getSession(),
  ]);

  if (!result.ok) {
    if (result.code === "forbidden") {
      redirect(
        `/sign-in?callbackURL=/documents/${encodeURIComponent(documentId)}&error=${encodeURIComponent(result.error)}`,
      );
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-6">
        <div className="max-w-md rounded-3xl bg-surface-container-low p-8 text-center">
          <h1 className="font-display text-2xl font-semibold">
            Document unavailable
          </h1>
          <p className="mt-3 text-on-surface-muted">{result.error}</p>
          <Link
            href="/documents"
            className="mt-6 inline-flex rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-on-primary"
          >
            Back to documents
          </Link>
        </div>
      </main>
    );
  }

  const documents =
    documentsResult.ok ? documentsResult.data : { owned: [], shared: [] };

  if (!session) {
    redirect(
      `/sign-in?callbackURL=/documents/${encodeURIComponent(documentId)}`,
    );
  }

  return (
    <DocumentEditorLoader
      document={result.data}
      documents={documents}
      currentUser={session.user}
    />
  );
}

export default function DocumentPage({ params }: DocumentPageProps) {
  return (
    <Suspense fallback={<DocumentFallback />}>
      <DocumentContent params={params} />
    </Suspense>
  );
}
