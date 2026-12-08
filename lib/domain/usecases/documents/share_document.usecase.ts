import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { database } from "@/database";
import { document, documentShare, user } from "@/database/schema";
import {
  DOCUMENT_PERMISSION,
  type DocumentResult,
  type DocumentShareItem,
} from "@/lib/entities/documents.type";

type ShareDocumentInput = {
  documentId: string;
  ownerId: string;
  email: string;
};

export async function shareDocument(
  input: ShareDocumentInput,
): Promise<DocumentResult<DocumentShareItem>> {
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
      error: "Only the document owner can share it.",
    };
  }

  const [recipient] = await database
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1);

  if (!recipient) {
    return {
      ok: false,
      code: "not-found",
      error: "No account exists for that email address.",
    };
  }

  if (recipient.id === input.ownerId) {
    return {
      ok: false,
      code: "validation",
      error: "You already own this document.",
    };
  }

  const [created] = await database
    .insert(documentShare)
    .values({
      id: randomUUID(),
      documentId: input.documentId,
      userId: recipient.id,
      permission: DOCUMENT_PERMISSION.EDITOR,
    })
    .onConflictDoNothing()
    .returning({ id: documentShare.id });

  if (!created) {
    return {
      ok: false,
      code: "validation",
      error: "This user already has access to the document.",
    };
  }

  return {
    ok: true,
    data: {
      id: created.id,
      userId: recipient.id,
      name: recipient.name,
      email: recipient.email,
      permission: DOCUMENT_PERMISSION.EDITOR,
    },
  };
}
