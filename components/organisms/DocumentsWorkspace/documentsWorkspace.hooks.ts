"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createDocumentAction,
  importDocumentAction,
} from "@/lib/domain/actions/documents.actions";
import type { DocumentList } from "@/lib/entities/documents.type";

export function useDocumentsWorkspace(initialDocuments: DocumentList) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [documents] = useState(initialDocuments);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    const refreshDocuments = () => router.refresh();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        refreshDocuments();
      }
    };

    refreshDocuments();
    window.addEventListener("focus", refreshDocuments);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.removeEventListener("focus", refreshDocuments);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [router]);

  const createDocument = async () => {
    setError(null);
    setIsCreating(true);

    try {
      const result = await createDocumentAction("Untitled document");
      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/documents/${result.data.id}`);
    } catch {
      setError("Unable to create a document. Try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const chooseFile = () => fileInputRef.current?.click();

  const importDocument = async (file: File | undefined) => {
    if (!file) return;

    setError(null);
    setIsImporting(true);

    try {
      const formData = new FormData();
      formData.set("file", file);

      const result = await importDocumentAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/documents/${result.data.id}`);
    } catch {
      setError("Unable to import this document. Try again.");
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return {
    documents,
    error,
    isBusy: isCreating || isImporting,
    isCreating,
    isImporting,
    fileInputRef,
    createDocument,
    chooseFile,
    importDocument,
  };
}
