import { randomUUID } from "node:crypto";
import { database } from "@/database";
import { document } from "@/database/schema";
import type { DocumentListItem } from "@/lib/entities/documents.type";
import { DOCUMENT_ACCESS } from "@/lib/entities/documents.type";

type CreateDocumentInput = {
  ownerId: string;
  title: string;
  content: Uint8Array;
  actorName: string;
  actorImage?: string | null;
};

export async function createDocument(
  input: CreateDocumentInput,
): Promise<DocumentListItem> {
  const [created] = await database
    .insert(document)
    .values({
      id: randomUUID(),
      ownerId: input.ownerId,
      title: input.title,
      content: Buffer.from(input.content),
      lastEditedById: input.ownerId,
      lastEditedByName: input.actorName,
      lastEditedByImage: input.actorImage ?? null,
    })
    .returning({
      id: document.id,
      ownerId: document.ownerId,
      title: document.title,
      revision: document.revision,
      updatedAt: document.updatedAt,
    });

  if (!created) {
    throw new Error("Failed to create document.");
  }

  return {
    ...created,
    access: DOCUMENT_ACCESS.OWNED,
    updatedAt: created.updatedAt.toISOString(),
    lastEditedBy: {
      id: input.ownerId,
      name: input.actorName,
      image: input.actorImage ?? null,
    },
  };
}
