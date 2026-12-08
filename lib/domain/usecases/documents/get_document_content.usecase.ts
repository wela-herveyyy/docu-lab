import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { document, documentShare } from "@/database/schema";
import type {
  DocumentContent,
  DocumentResult,
} from "@/lib/entities/documents.type";

type GetDocumentContentInput = {
  documentId: string;
  userId: string;
};

export async function getDocumentContent(
  input: GetDocumentContentInput,
): Promise<DocumentResult<DocumentContent>> {
  const [record] = await database
    .select({
      id: document.id,
      ownerId: document.ownerId,
      title: document.title,
      revision: document.revision,
      content: document.content,
    })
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

  return {
    ok: true,
    data: {
      id: record.id,
      title: record.title,
      revision: record.revision,
      content: new Uint8Array(record.content),
    },
  };
}
