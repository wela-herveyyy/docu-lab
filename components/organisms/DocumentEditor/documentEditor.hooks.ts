"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DocxEditorRef } from "@docx-editor.dev/react";
import {
  renameDocumentAction,
  revokeDocumentShareAction,
  shareDocumentAction,
} from "@/lib/domain/actions/documents.actions";
import {
  DOCUMENT_CONFLICT_CODE,
  type DocumentEditorData,
  type DocumentShareItem,
} from "@/lib/entities/documents.type";

type SaveStatus = "loading" | "saved" | "dirty" | "saving" | "error";

export function useDocumentEditor(initialDocument: DocumentEditorData) {
  const editorRef = useRef<DocxEditorRef>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const rerunSaveRef = useRef(false);
  const revisionRef = useRef(initialDocument.revision);
  const [content, setContent] = useState<Uint8Array | null>(null);
  const [title, setTitle] = useState(initialDocument.title);
  const [savedTitle, setSavedTitle] = useState(initialDocument.title);
  const [revision, setRevision] = useState(initialDocument.revision);
  const [shares, setShares] = useState(initialDocument.shares);
  const [shareEmail, setShareEmail] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("loading");
  const [isRenaming, setIsRenaming] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(
          `/api/documents/${encodeURIComponent(initialDocument.id)}/content`,
          { cache: "no-store" },
        );

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(body?.error || "Unable to load this document.");
        }

        const serverRevision = Number(
          response.headers.get("X-Document-Revision"),
        );
        const bytes = new Uint8Array(await response.arrayBuffer());

        if (!cancelled) {
          if (Number.isInteger(serverRevision)) {
            revisionRef.current = serverRevision;
            setRevision(serverRevision);
          }
          setContent(bytes);
          setSaveStatus("saved");
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this document.",
          );
          setSaveStatus("error");
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [initialDocument.id, savedTitle]);

  const persist = useCallback(async () => {
    if (savingRef.current) {
      rerunSaveRef.current = true;
      return;
    }

    savingRef.current = true;
    setSaveStatus("saving");
    setError(null);

    try {
      do {
        rerunSaveRef.current = false;
        const buffer = await editorRef.current?.save();

        if (!buffer) {
          throw new Error("The editor is still loading. Try again.");
        }

        const response = await fetch(
          `/api/documents/${encodeURIComponent(initialDocument.id)}/content`,
          {
            method: "PUT",
            headers: {
              "Content-Type":
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              "X-Document-Revision": String(revisionRef.current),
            },
            body: buffer,
          },
        );

        const body = (await response.json().catch(() => null)) as
          | {
              revision?: number;
              updatedAt?: string;
              error?: string;
              code?: string;
            }
          | null;

        if (!response.ok || body?.revision === undefined) {
          if (body?.code === DOCUMENT_CONFLICT_CODE) {
            throw new Error(
              "This document changed in another session. Reload the page before saving again.",
            );
          }
          throw new Error(body?.error || "Unable to save this document.");
        }

        revisionRef.current = body.revision;
        setRevision(body.revision);
      } while (rerunSaveRef.current);

      setSaveStatus("saved");
    } catch (saveError) {
      setSaveStatus("error");
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save this document.",
      );
    } finally {
      savingRef.current = false;
      rerunSaveRef.current = false;
    }
  }, [initialDocument.id]);

  const onChange = useCallback(() => {
    setSaveStatus((current) => (current === "saving" ? current : "dirty"));

    if (savingRef.current) {
      rerunSaveRef.current = true;
      return;
    }

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => void persist(), 1200);
  }, [persist]);

  const rename = async () => {
    const nextTitle = title.trim();
    if (!nextTitle || nextTitle === savedTitle) return;

    setIsRenaming(true);
    setError(null);

    try {
      const result = await renameDocumentAction(initialDocument.id, nextTitle);
      if (!result.ok) {
        setTitle(savedTitle);
        setError(result.error);
        return;
      }
      setSavedTitle(result.data.title);
      setTitle(result.data.title);
    } finally {
      setIsRenaming(false);
    }
  };

  const share = async () => {
    setIsSharing(true);
    setError(null);

    try {
      const result = await shareDocumentAction(
        initialDocument.id,
        shareEmail,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setShares((current) => [...current, result.data]);
      setShareEmail("");
    } finally {
      setIsSharing(false);
    }
  };

  const revoke = async (shareItem: DocumentShareItem) => {
    setError(null);
    const result = await revokeDocumentShareAction(
      initialDocument.id,
      shareItem.id,
    );

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setShares((current) =>
      current.filter((item) => item.id !== shareItem.id),
    );
  };

  const download = async () => {
    setError(null);

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(initialDocument.id)}/content`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error || "Unable to download this document.");
      }

      const blob = new Blob([await response.arrayBuffer()], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${savedTitle || "document"}.docx`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "Unable to download this document.",
      );
    }
  };

  return {
    editorRef,
    content,
    title,
    savedTitle,
    revision,
    shares,
    shareEmail,
    saveStatus,
    isRenaming,
    isSharing,
    error,
    setTitle,
    setShareEmail,
    onChange,
    persist,
    rename,
    share,
    revoke,
    download,
  };
}
