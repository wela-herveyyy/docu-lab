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
  type DocumentActivityItem,
  type DocumentEditorData,
  type DocumentShareItem,
  mergeDocumentActivity,
} from "@/lib/entities/documents.type";

type SaveStatus = "loading" | "saved" | "dirty" | "saving" | "error";
type ActivityConnection = "connecting" | "live" | "reconnecting";

export function useDocumentEditor(
  initialDocument: DocumentEditorData,
  currentUserId: string,
) {
  const editorRef = useRef<DocxEditorRef>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const rerunSaveRef = useRef(false);
  const hasLocalChangesRef = useRef(false);
  const applyingRemoteRef = useRef(false);
  const revisionRef = useRef(initialDocument.revision);
  const activityIdsRef = useRef(
    new Set(initialDocument.activities.map((activity) => activity.id)),
  );
  const [content, setContent] = useState<Uint8Array | null>(null);
  const [title, setTitle] = useState(initialDocument.title);
  const [savedTitle, setSavedTitle] = useState(initialDocument.title);
  const [revision, setRevision] = useState(initialDocument.revision);
  const [shares, setShares] = useState(initialDocument.shares);
  const [activities, setActivities] = useState(initialDocument.activities);
  const [lastEditedBy, setLastEditedBy] = useState(
    initialDocument.lastEditedBy,
  );
  const [remoteActivity, setRemoteActivity] =
    useState<DocumentActivityItem | null>(null);
  const [activityConnection, setActivityConnection] =
    useState<ActivityConnection>("connecting");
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
  }, [initialDocument.id]);

  const registerActivity = useCallback((activity: DocumentActivityItem) => {
    if (activityIdsRef.current.has(activity.id)) return;
    activityIdsRef.current.add(activity.id);
    setActivities((current) =>
      mergeDocumentActivity(current, activity),
    );
    setLastEditedBy({
      id: activity.actorId,
      name: activity.actorName,
      image: activity.actorImage,
    });
  }, []);

  const reloadLatest = useCallback(async () => {
    setError(null);
    setSaveStatus("loading");

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(initialDocument.id)}/content`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error("Unable to load the latest document.");
      }

      const nextRevision = Number(
        response.headers.get("X-Document-Revision"),
      );
      const bytes = new Uint8Array(await response.arrayBuffer());

      if (!Number.isInteger(nextRevision)) {
        throw new Error("The server did not return a valid revision.");
      }

      applyingRemoteRef.current = true;
      editorRef.current?.load(bytes);
      revisionRef.current = nextRevision;
      setRevision(nextRevision);
      hasLocalChangesRef.current = false;
      setRemoteActivity(null);
      setSaveStatus("saved");
      setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 500);
    } catch (reloadError) {
      applyingRemoteRef.current = false;
      setSaveStatus("error");
      setError(
        reloadError instanceof Error
          ? reloadError.message
          : "Unable to load the latest document.",
      );
    }
  }, [initialDocument.id]);

  useEffect(() => {
    const source = new EventSource(
      `/api/documents/${encodeURIComponent(initialDocument.id)}/activity?after=${revisionRef.current}`,
    );

    const onOpen = () => setActivityConnection("live");
    const onActivity = (event: MessageEvent<string>) => {
      const activity = JSON.parse(event.data) as DocumentActivityItem;
      registerActivity(activity);
      setActivityConnection("live");

      if (activity.actorId !== currentUserId) {
        setRemoteActivity(activity);
        if (!hasLocalChangesRef.current && !savingRef.current) {
          void reloadLatest();
        }
      }
    };
    const onReconnect = () => setActivityConnection("reconnecting");
    const onAccessLost = (event: MessageEvent<string>) => {
      const body = JSON.parse(event.data) as { error?: string };
      setError(body.error || "Access to this document changed.");
      source.close();
    };

    source.addEventListener("open", onOpen);
    source.addEventListener("activity", onActivity);
    source.addEventListener("access-lost", onAccessLost);
    source.addEventListener("error", onReconnect);

    return () => {
      source.close();
    };
  }, [
    currentUserId,
    initialDocument.id,
    registerActivity,
    reloadLatest,
  ]);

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
              activity?: DocumentActivityItem;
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
        if (body.activity) {
          registerActivity(body.activity);
        }
      } while (rerunSaveRef.current);

      hasLocalChangesRef.current = false;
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
  }, [initialDocument.id, registerActivity]);

  const onChange = useCallback(() => {
    if (applyingRemoteRef.current) return;

    hasLocalChangesRef.current = true;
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
    activities,
    lastEditedBy,
    remoteActivity,
    activityConnection,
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
    reloadLatest,
  };
}
