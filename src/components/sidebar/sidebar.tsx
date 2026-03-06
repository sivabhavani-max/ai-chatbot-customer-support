"use client";

import { UploadedDocument } from "@/types";
import { FileUpload } from "@/components/upload/file-upload";
import { DocumentList } from "./document-list";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Bot, Plus, Trash2, Moon, Sun } from "lucide-react";
import { useSyncExternalStore, useCallback, useEffect, useState } from "react";

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribeToTheme(callback: () => void): () => void {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

// Initialize theme from localStorage on first load (runs once at module level)
if (typeof window !== "undefined") {
  const saved = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = saved === "dark" || (!saved && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
}

interface SidebarProps {
  documents: UploadedDocument[];
  isUploading: boolean;
  uploadError: string | null;
  onUpload: (file: File) => void;
  onRemoveDocument: (id: string) => void;
  onClearChat: () => void;
  onNewChat: () => void;
}

export function Sidebar({
  documents,
  isUploading,
  uploadError,
  onUpload,
  onRemoveDocument,
  onClearChat,
  onNewChat,
}: SidebarProps) {
  const isDark = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerSnapshot);
  const [provider, setProvider] = useState<string>("");

  useEffect(() => {
    fetch("/api/provider")
      .then((r) => r.json())
      .then((d) => setProvider(d.provider))
      .catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    const newDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", newDark);
    localStorage.setItem("theme", newDark ? "dark" : "light");
  }, []);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-muted/30">
      {/* Header */}
      <div className="shrink-0 flex items-center gap-3 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Bot className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold">AI Support</h1>
          <p className="text-[10px] text-muted-foreground">
            {provider === "openai"
              ? "Powered by OpenAI"
              : provider === "gemini"
                ? "Powered by Gemini"
                : ""}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleTheme}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>

      {/* New Chat */}
      <div className="shrink-0 px-3 pb-3">
        <Button
          onClick={onNewChat}
          variant="outline"
          className="w-full justify-start gap-2"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      <Separator />

      {/* Upload */}
      <div className="shrink-0 p-3">
        <h3 className="text-xs font-medium text-muted-foreground mb-2 px-1">
          Upload Documents
        </h3>
        <FileUpload
          onUpload={onUpload}
          isUploading={isUploading}
          error={uploadError}
        />
      </div>

      <Separator />

      {/* Documents */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3">
        <DocumentList documents={documents} onRemove={onRemoveDocument} />
      </div>

      {/* Footer */}
      <Separator />
      <div className="shrink-0 p-3">
        <Button
          onClick={onClearChat}
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
          Clear Chat
        </Button>
      </div>
    </div>
  );
}
