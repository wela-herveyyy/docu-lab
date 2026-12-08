import { and, asc, eq, gt } from "drizzle-orm";
import { database } from "@/database";
import { document, documentActivity, documentShare } from "@/database/schema";
import {
  DOCUMENT_ACTIVITY_KIND,
  type DocumentActivityItem,
  type DocumentResult,
} from "@/lib/entities/documents.type";

type GetDocumentActivityInput = {
  documentId: string;
  userId: string;
  afterRevision: number;
};

export async function getDocumentActivity(
  input: GetDocumentActivityInput,
): Promise<DocumentResult<DocumentActivityItem[]>> {
  const [record] = await database
    .select({ id: document.id, ownerId: document.ownerId })
    .from(document)
    .where(eq(document.id, input.documentId))
    .limit(1);

  if (!record) {
    return { ok: false, code: "not-found", error: "Document not found." };
  }

  if (record.ownerId !== input.userId) {
    const [share] = await database
      .select({ id: documentShare.id })
      .from(documentShare)
      .where(
        and(
          eq(documentShare.documentId, input.documentId),
          eq(documentShare.userId, input.userId),
        ),
      )
      .limit(1);

    if (!share) {
      return { ok: false, code: "not-found", error: "Document not found." };
    }
  }

  const rows = await database
    .select()
    .from(documentActivity)
    .where(
      and(
        eq(documentActivity.documentId, input.documentId),
        gt(documentActivity.revision, input.afterRevision),
      ),
    )
    .orderBy(asc(documentActivity.revision))
    .limit(50);

  return {
    ok: true,
    data: rows.map((row) => ({
      id: row.id,
      documentId: row.documentId,
      actorId: row.actorId,
      actorName: row.actorName,
      actorImage: row.actorImage,
      revision: row.revision,
      kind: DOCUMENT_ACTIVITY_KIND.SAVE,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
