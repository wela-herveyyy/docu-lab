"use server";

import { blankDocumentBytes } from "@docx-editor.dev/core/editor";
import { auth } from "@/lib/domain/services/auth.service";
import {
  createDocument,
  getDocument,
  getDocumentContent,
  getDocuments,
  renameDocument,
  revokeShare,
  saveDocument,
  shareDocument,
} from "@/lib/domain/services/documents.service";
import { logAction } from "@/lib/domain/usecases/auth/log_action.usecase";
import {
  MAX_DOCX_FILE_SIZE,
  canManageDocument,
  canViewDocument,
  documentTitleFromFilename,
  hasZipSignature,
  normalizeDocumentTitle,
  validateDocxFile,
  type DocumentContent,
  type DocumentActivityItem,
  type DocumentEditorData,
  type DocumentList,
  type DocumentListItem,
  type DocumentResult,
  type DocumentShareItem,
} from "@/lib/entities/documents.type";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected document error.";
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

async function validateDocumentBytes(file: File) {
  const validationError = validateDocxFile(file);

  if (validationError) {
    return validationError;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  if (!hasZipSignature(bytes)) {
    return "The selected file is not a valid DOCX package.";
  }

  return bytes;
}

export async function getDocumentsAction(): Promise<
  DocumentResult<DocumentList>
> {
  const action = "documents:list";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({
        userId: "anonymous",
        action,
        success: false,
        error: "Authentication required.",
      });
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const data = await getDocuments(userSession.user.id);

    await logAction({
      userId: userSession.user.id,
      action,
      success: true,
      role: userSession.user.role,
    });

    return { ok: true, data };
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
    });
    return { ok: false, error: message };
  }
}

export async function getDocumentAction(
  documentId: string,
): Promise<DocumentResult<DocumentEditorData>> {
  const action = "documents:get";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({
        userId: "anonymous",
        action,
        success: false,
        error: "Authentication required.",
        metadata: { documentId },
      });
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const result = await getDocument({
      documentId,
      userId: userSession.user.id,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { documentId },
    });

    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
      metadata: { documentId },
    });
    return { ok: false, error: message };
  }
}

export async function getDocumentContentAction(
  documentId: string,
): Promise<DocumentResult<DocumentContent>> {
  const action = "documents:content";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const result = await getDocumentContent({
      documentId,
      userId: userSession.user.id,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { documentId },
    });

    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
      metadata: { documentId },
    });
    return { ok: false, error: message };
  }
}

export async function createDocumentAction(
  title = "Untitled document",
): Promise<DocumentResult<DocumentListItem>> {
  const action = "documents:create";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const normalizedTitle = normalizeDocumentTitle(title);
    if (!normalizedTitle) {
      return {
        ok: false,
        error: "Document title is required.",
        code: "validation",
      };
    }

    const data = await createDocument({
      ownerId: userSession.user.id,
      title: normalizedTitle,
      content: blankDocumentBytes(),
      actorName: userSession.user.name,
      actorImage: userSession.user.image,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: true,
      role: userSession.user.role,
      metadata: { documentId: data.id },
    });

    return { ok: true, data };
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
    });
    return { ok: false, error: message };
  }
}

export async function importDocumentAction(
  formData: FormData,
): Promise<DocumentResult<DocumentListItem>> {
  const action = "documents:import";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const value = formData.get("file");
    if (!(value instanceof File)) {
      return {
        ok: false,
        error: "Choose a DOCX file to import.",
        code: "validation",
      };
    }

    const bytes = await validateDocumentBytes(value);
    if (typeof bytes === "string") {
      return { ok: false, error: bytes, code: "validation" };
    }

    const suppliedTitle = readText(formData, "title");
    const data = await createDocument({
      ownerId: userSession.user.id,
      title:
        normalizeDocumentTitle(suppliedTitle) ||
        normalizeDocumentTitle(documentTitleFromFilename(value.name)),
      content: bytes,
      actorName: userSession.user.name,
      actorImage: userSession.user.image,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: true,
      role: userSession.user.role,
      metadata: { documentId: data.id, size: value.size },
    });

    return { ok: true, data };
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
    });
    return { ok: false, error: message };
  }
}

export async function renameDocumentAction(
  documentId: string,
  title: string,
): Promise<DocumentResult<{ title: string }>> {
  const action = "documents:rename";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const normalizedTitle = normalizeDocumentTitle(title);
    if (!normalizedTitle) {
      return {
        ok: false,
        error: "Document title is required.",
        code: "validation",
      };
    }

    const current = await getDocument({
      documentId,
      userId: userSession.user.id,
    });
    if (!current.ok) {
      return current;
    }

    if (!canManageDocument(current.data.ownerId, userSession.user.id)) {
      return {
        ok: false,
        code: "forbidden",
        error: "Only the document owner can rename it.",
      };
    }

    const result = await renameDocument({
      documentId,
      userId: userSession.user.id,
      title: normalizedTitle,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { documentId },
    });

    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
      metadata: { documentId },
    });
    return { ok: false, error: message };
  }
}

export async function saveDocumentAction(
  formData: FormData,
): Promise<
  DocumentResult<{
    revision: number;
    updatedAt: string;
    activity: DocumentActivityItem;
  }>
> {
  const action = "documents:save";
  const documentId = readText(formData, "documentId");
  const expectedRevision = Number(readText(formData, "expectedRevision"));

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const current = await getDocument({
      documentId,
      userId: userSession.user.id,
    });
    if (!current.ok || !canViewDocument(
      current.data.ownerId,
      userSession.user.id,
      current.data.access === "shared",
    )) {
      return {
        ok: false,
        code: "not-found",
        error: "Document not found.",
      };
    }

    const value = formData.get("file");
    if (!(value instanceof File)) {
      return {
        ok: false,
        error: "Saved document content is missing.",
        code: "validation",
      };
    }

    if (value.size === 0 || value.size > MAX_DOCX_FILE_SIZE) {
      return {
        ok: false,
        error: "Saved document must be between 1 byte and 10 MB.",
        code: "validation",
      };
    }

    if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
      return {
        ok: false,
        error: "A valid document revision is required.",
        code: "validation",
      };
    }

    const content = new Uint8Array(await value.arrayBuffer());
    if (!hasZipSignature(content)) {
      return {
        ok: false,
        error: "Saved content is not a valid DOCX package.",
        code: "validation",
      };
    }

    const result = await saveDocument({
      documentId,
      userId: userSession.user.id,
      expectedRevision,
      content,
      actorName: userSession.user.name,
      actorImage: userSession.user.image,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: {
        documentId,
        expectedRevision,
        size: value.size,
      },
    });

    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
      metadata: { documentId },
    });
    return { ok: false, error: message };
  }
}

export async function shareDocumentAction(
  documentId: string,
  email: string,
): Promise<DocumentResult<DocumentShareItem>> {
  const action = "documents:share";
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return {
        ok: false,
        error: "Enter a valid account email address.",
        code: "validation",
      };
    }

    const current = await getDocument({
      documentId,
      userId: userSession.user.id,
    });
    if (!current.ok) {
      return current;
    }

    if (!canManageDocument(current.data.ownerId, userSession.user.id)) {
      return {
        ok: false,
        code: "forbidden",
        error: "Only the document owner can share it.",
      };
    }

    const result = await shareDocument({
      documentId,
      ownerId: userSession.user.id,
      email: normalizedEmail,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { documentId },
    });

    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
      metadata: { documentId },
    });
    return { ok: false, error: message };
  }
}

export async function revokeDocumentShareAction(
  documentId: string,
  shareId: string,
): Promise<DocumentResult> {
  const action = "documents:revoke-share";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: "Authentication required.", code: "forbidden" };
    }

    const current = await getDocument({
      documentId,
      userId: userSession.user.id,
    });
    if (!current.ok) {
      return current;
    }

    if (!canManageDocument(current.data.ownerId, userSession.user.id)) {
      return {
        ok: false,
        code: "forbidden",
        error: "Only the document owner can revoke access.",
      };
    }

    const result = await revokeShare({
      documentId,
      ownerId: userSession.user.id,
      shareId,
    });

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { documentId, shareId },
    });

    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({
      userId: "unknown",
      action,
      success: false,
      error: message,
      metadata: { documentId, shareId },
    });
    return { ok: false, error: message };
  }
}
