import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { document, documentActivity, documentShare } from "@/database/schema";
import {
  DOCUMENT_ACTIVITY_KIND,
  DOCUMENT_CONFLICT_CODE,
  isDocumentRevisionCurrent,
  type DocumentActivityItem,
  type DocumentResult,
} from "@/lib/entities/documents.type";

type SaveDocumentInput = {
  documentId: string;
  userId: string;
  expectedRevision: number;
  content: Uint8Array;
  actorName: string;
  actorImage?: string | null;
};

export async function saveDocument(
  input: SaveDocumentInput,
): Promise<
  DocumentResult<{
    revision: number;
    updatedAt: string;
    activity: DocumentActivityItem;
  }>
> {
  return database.transaction(async (transaction) => {
    const [record] = await transaction
      .select({
        id: document.id,
        ownerId: document.ownerId,
        revision: document.revision,
      })
      .from(document)
      .where(eq(document.id, input.documentId))
      .for("update")
      .limit(1);

    if (!record) {
      return { ok: false, code: "not-found", error: "Document not found." };
    }

    if (record.ownerId !== input.userId) {
      const [share] = await transaction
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

    if (
      !isDocumentRevisionCurrent(record.revision, input.expectedRevision)
    ) {
      return {
        ok: false,
        code: DOCUMENT_CONFLICT_CODE,
        error:
          "This document changed in another session. Reload it before saving again.",
      };
    }

    const revision = record.revision + 1;
    const updatedAt = new Date();
    const [saved] = await transaction
      .update(document)
      .set({
        content: Buffer.from(input.content),
        revision,
        updatedAt,
        lastEditedById: input.userId,
        lastEditedByName: input.actorName,
        lastEditedByImage: input.actorImage ?? null,
      })
      .where(
        and(
          eq(document.id, input.documentId),
          eq(document.revision, input.expectedRevision),
        ),
      )
      .returning({ revision: document.revision, updatedAt: document.updatedAt });

    if (!saved) {
      return {
        ok: false,
        code: DOCUMENT_CONFLICT_CODE,
        error:
          "This document changed in another session. Reload it before saving again.",
      };
    }

    const [activity] = await transaction
      .insert(documentActivity)
      .values({
        id: randomUUID(),
        documentId: input.documentId,
        actorId: input.userId,
        actorName: input.actorName,
        actorImage: input.actorImage ?? null,
        revision,
        kind: DOCUMENT_ACTIVITY_KIND.SAVE,
        createdAt: updatedAt,
      })
      .returning();

    if (!activity) {
      throw new Error("Failed to record document activity.");
    }

    return {
      ok: true,
      data: {
        revision: saved.revision,
        updatedAt: saved.updatedAt.toISOString(),
        activity: {
          id: activity.id,
          documentId: activity.documentId,
          actorId: activity.actorId,
          actorName: activity.actorName,
          actorImage: activity.actorImage,
          revision: activity.revision,
          kind: DOCUMENT_ACTIVITY_KIND.SAVE,
          createdAt: activity.createdAt.toISOString(),
        },
      },
    };
  });
}
