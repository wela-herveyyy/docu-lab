import type { document, documentShare } from "@/database/schema";

export const DOCUMENT_PERMISSION = {
  EDITOR: "editor",
} as const;

export type DocumentPermission =
  (typeof DOCUMENT_PERMISSION)[keyof typeof DOCUMENT_PERMISSION];

export const DOCUMENT_ACCESS = {
  OWNED: "owned",
  SHARED: "shared",
} as const;

export type DocumentAccess =
  (typeof DOCUMENT_ACCESS)[keyof typeof DOCUMENT_ACCESS];

export const MAX_DOCX_FILE_SIZE = 10 * 1024 * 1024;
export const DOCX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const DOCUMENT_CONFLICT_CODE = "document:revision-conflict";

export type DocumentSelect = typeof document.$inferSelect;
export type DocumentShareSelect = typeof documentShare.$inferSelect;

export type DocumentListItem = {
  id: string;
  ownerId: string;
  title: string;
  revision: number;
  access: DocumentAccess;
  updatedAt: string;
};

export type DocumentShareItem = {
  id: string;
  userId: string;
  name: string;
  email: string;
  permission: DocumentPermission;
};

export type DocumentEditorData = DocumentListItem & {
  canManage: boolean;
  shares: DocumentShareItem[];
};

export type DocumentList = {
  owned: DocumentListItem[];
  shared: DocumentListItem[];
};

export type DocumentContent = {
  id: string;
  title: string;
  revision: number;
  content: Uint8Array;
};

export type DocumentResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      code?: "validation" | "not-found" | "forbidden" | typeof DOCUMENT_CONFLICT_CODE;
    };

export function canViewDocument(
  documentOwnerId: string,
  userId: string,
  isShared: boolean,
) {
  return documentOwnerId === userId || isShared;
}

export function canManageDocument(documentOwnerId: string, userId: string) {
  return documentOwnerId === userId;
}

export function isDocumentRevisionCurrent(current: number, expected: number) {
  return current === expected;
}

export function validateDocxFile(
  file: Pick<File, "name" | "size" | "type">,
): string | null {
  if (!file.name.toLowerCase().endsWith(".docx")) {
    return "Only .docx files are supported.";
  }

  if (file.size === 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_DOCX_FILE_SIZE) {
    return "The selected file is larger than 10 MB.";
  }

  const supportedMimeTypes = new Set([
    "",
    DOCX_MIME_TYPE,
    "application/zip",
    "application/octet-stream",
  ]);

  if (!supportedMimeTypes.has(file.type)) {
    return "The selected file is not a valid DOCX upload.";
  }

  return null;
}

export function hasZipSignature(bytes: Uint8Array) {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] >= 0x03 &&
    bytes[2] <= 0x07 &&
    bytes[3] === 0x04
  );
}

export function documentTitleFromFilename(filename: string) {
  const title = filename.replace(/\.docx$/i, "").trim();
  return title || "Untitled document";
}

export function normalizeDocumentTitle(title: string) {
  return title.trim().slice(0, 255);
}
