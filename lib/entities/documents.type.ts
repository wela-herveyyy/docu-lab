import type {
  document,
  documentActivity,
  documentShare,
} from "@/database/schema";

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
export const DOCUMENT_ACTIVITY_KIND = {
  SAVE: "save",
} as const;

export type DocumentSelect = typeof document.$inferSelect;
export type DocumentShareSelect = typeof documentShare.$inferSelect;
export type DocumentActivitySelect = typeof documentActivity.$inferSelect;

export type DocumentEditorIdentity = {
  id: string | null;
  name: string;
  image: string | null;
};

export type DocumentActivityItem = {
  id: string;
  documentId: string;
  actorId: string | null;
  actorName: string;
  actorImage: string | null;
  revision: number;
  kind: (typeof DOCUMENT_ACTIVITY_KIND)[keyof typeof DOCUMENT_ACTIVITY_KIND];
  createdAt: string;
};

export type DocumentListItem = {
  id: string;
  ownerId: string;
  title: string;
  revision: number;
  access: DocumentAccess;
  updatedAt: string;
  lastEditedBy: DocumentEditorIdentity | null;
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
  activities: DocumentActivityItem[];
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

export function formatActivityTime(
  value: string,
  now = Date.now(),
) {
  const timestamp = new Date(value).getTime();
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));

  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function mergeDocumentActivity(
  current: DocumentActivityItem[],
  incoming: DocumentActivityItem,
  limit = 50,
) {
  const unique = new Map(
    [incoming, ...current].map((activity) => [activity.id, activity]),
  );

  return [...unique.values()]
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime() ||
        right.revision - left.revision,
    )
    .slice(0, limit);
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
