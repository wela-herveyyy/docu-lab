import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DocumentsWorkspace } from "@/components/organisms/DocumentsWorkspace/DocumentsWorkspace";
import { getDocumentsAction } from "@/lib/domain/actions/documents.actions";
import { getSession } from "@/lib/domain/services/auth.service";

function DocumentsFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface text-on-surface-muted">
      Loading documents...
    </main>
  );
}

async function DocumentsContent() {
  await connection();

  const [result, session] = await Promise.all([
    getDocumentsAction(),
    getSession(),
  ]);

  if (!result.ok) {
    redirect(
      `/sign-in?callbackURL=/documents&error=${encodeURIComponent(result.error)}`,
    );
  }

  if (!session) {
    redirect("/sign-in?callbackURL=/documents");
  }

  return (
    <DocumentsWorkspace
      initialDocuments={result.data}
      currentUser={session.user}
    />
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={<DocumentsFallback />}>
      <DocumentsContent />
    </Suspense>
  );
}
