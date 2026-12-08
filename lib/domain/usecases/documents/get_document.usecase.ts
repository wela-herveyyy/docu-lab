import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { document, documentShare, user } from "@/database/schema";
import {
  DOCUMENT_ACCESS,
  DOCUMENT_PERMISSION,
  type DocumentEditorData,
  type DocumentResult,
} from "@/lib/entities/documents.type";

type GetDocumentInput = {
  documentId: string;
  userId: string;
};

export async function getDocument(
  input: GetDocumentInput,
): Promise<DocumentResult<DocumentEditorData>> {
  const [record] = await database
    .select()
    .from(document)
    .where(eq(document.id, input.documentId))
    .limit(1);

  if (!record) {
    return { ok: false, code: "not-found", error: "Document not found." };
  }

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

  const isOwner = record.ownerId === input.userId;

  if (!isOwner && !share) {
    return { ok: false, code: "not-found", error: "Document not found." };
  }

  const shareRows = isOwner
    ? await database
        .select({
          id: documentShare.id,
          userId: documentShare.userId,
          name: user.name,
          email: user.email,
          permission: documentShare.permission,
        })
        .from(documentShare)
        .innerJoin(user, eq(documentShare.userId, user.id))
        .where(eq(documentShare.documentId, input.documentId))
    : [];

  return {
    ok: true,
    data: {
      id: record.id,
      ownerId: record.ownerId,
      title: record.title,
      revision: record.revision,
      access: isOwner ? DOCUMENT_ACCESS.OWNED : DOCUMENT_ACCESS.SHARED,
      updatedAt: record.updatedAt.toISOString(),
      canManage: isOwner,
      shares: shareRows.map((row) => ({
        ...row,
        permission: DOCUMENT_PERMISSION.EDITOR,
      })),
    },
  };
}
