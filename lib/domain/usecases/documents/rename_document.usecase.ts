import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { document } from "@/database/schema";
import type { DocumentResult } from "@/lib/entities/documents.type";

type RenameDocumentInput = {
  documentId: string;
  userId: string;
  title: string;
};

export async function renameDocument(
  input: RenameDocumentInput,
): Promise<DocumentResult<{ title: string }>> {
  const [renamed] = await database
    .update(document)
    .set({ title: input.title, updatedAt: new Date() })
    .where(
      and(eq(document.id, input.documentId), eq(document.ownerId, input.userId)),
    )
    .returning({ title: document.title });

  if (!renamed) {
    return {
      ok: false,
      code: "forbidden",
      error: "Only the document owner can rename it.",
    };
  }

  return { ok: true, data: renamed };
}
