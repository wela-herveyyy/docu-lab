import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { document, documentShare } from "@/database/schema";
import type { DocumentResult } from "@/lib/entities/documents.type";

type RevokeShareInput = {
  documentId: string;
  ownerId: string;
  shareId: string;
};

export async function revokeShare(
  input: RevokeShareInput,
): Promise<DocumentResult> {
  const [ownedDocument] = await database
    .select({ id: document.id })
    .from(document)
    .where(
      and(eq(document.id, input.documentId), eq(document.ownerId, input.ownerId)),
    )
    .limit(1);

  if (!ownedDocument) {
    return {
      ok: false,
      code: "forbidden",
      error: "Only the document owner can revoke access.",
    };
  }

  const removed = await database
    .delete(documentShare)
    .where(
      and(
        eq(documentShare.id, input.shareId),
        eq(documentShare.documentId, input.documentId),
      ),
    )
    .returning({ id: documentShare.id });

  if (removed.length === 0) {
    return {
      ok: false,
      code: "not-found",
      error: "Document share not found.",
    };
  }

  return { ok: true, data: undefined };
}
