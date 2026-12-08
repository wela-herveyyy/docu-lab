import { desc, eq } from "drizzle-orm";
import { database } from "@/database";
import { document, documentShare } from "@/database/schema";
import {
  DOCUMENT_ACCESS,
  type DocumentList,
  type DocumentListItem,
} from "@/lib/entities/documents.type";

type DocumentRow = {
  id: string;
  ownerId: string;
  title: string;
  revision: number;
  updatedAt: Date;
  lastEditedById: string | null;
  lastEditedByName: string | null;
  lastEditedByImage: string | null;
};

function toListItem(row: DocumentRow, access: DocumentListItem["access"]) {
  return {
    id: row.id,
    ownerId: row.ownerId,
    title: row.title,
    revision: row.revision,
    access,
    updatedAt: row.updatedAt.toISOString(),
    lastEditedBy:
      row.lastEditedByName && row.lastEditedById
        ? {
            id: row.lastEditedById,
            name: row.lastEditedByName,
            image: row.lastEditedByImage,
          }
        : null,
  } satisfies DocumentListItem;
}

export async function listDocuments(userId: string): Promise<DocumentList> {
  const ownedRows = await database
    .select({
      id: document.id,
      ownerId: document.ownerId,
      title: document.title,
      revision: document.revision,
      updatedAt: document.updatedAt,
      lastEditedById: document.lastEditedById,
      lastEditedByName: document.lastEditedByName,
      lastEditedByImage: document.lastEditedByImage,
    })
    .from(document)
    .where(eq(document.ownerId, userId))
    .orderBy(desc(document.updatedAt));

  const sharedRows = await database
    .select({
      id: document.id,
      ownerId: document.ownerId,
      title: document.title,
      revision: document.revision,
      updatedAt: document.updatedAt,
      lastEditedById: document.lastEditedById,
      lastEditedByName: document.lastEditedByName,
      lastEditedByImage: document.lastEditedByImage,
    })
    .from(documentShare)
    .innerJoin(document, eq(documentShare.documentId, document.id))
    .where(eq(documentShare.userId, userId))
    .orderBy(desc(document.updatedAt));

  return {
    owned: ownedRows.map((row) => toListItem(row, DOCUMENT_ACCESS.OWNED)),
    shared: sharedRows.map((row) => toListItem(row, DOCUMENT_ACCESS.SHARED)),
  };
}
