"use client";

import { useState, useCallback } from "react";
import { UploadedDocument } from "@/types";

export function useDocuments() {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploadDocument = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.success && data.document) {
        setDocuments((prev) => [...prev, data.document]);
      } else {
        setUploadError(data.error || "Upload failed");
      }
    } catch {
      setUploadError("Failed to upload document");
    } finally {
      setIsUploading(false);
    }
  }, []);

  const removeDocument = useCallback(async (documentId: string) => {
    try {
      await fetch("/api/documents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId }),
      });
      setDocuments((prev) => prev.filter((d) => d.id !== documentId));
    } catch {
      // Silently fail -- document still removed from UI
      setDocuments((prev) => prev.filter((d) => d.id !== documentId));
    }
  }, []);

  return { documents, isUploading, uploadError, uploadDocument, removeDocument };
}
