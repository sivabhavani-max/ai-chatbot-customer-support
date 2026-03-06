"use client";

import { UploadedDocument } from "@/types";
import { Button } from "@/components/ui/button";
import {
  FileText,
  FileSpreadsheet,
  ImageIcon,
  File,
  X,
} from "lucide-react";

interface DocumentListProps {
  documents: UploadedDocument[];
  onRemove: (id: string) => void;
}

function getDocIcon(type: string) {
  switch (type) {
    case "pdf":
      return <FileText className="h-4 w-4 text-red-500" />;
    case "csv":
      return <FileSpreadsheet className="h-4 w-4 text-green-500" />;
    case "image":
      return <ImageIcon className="h-4 w-4 text-blue-500" />;
    case "docx":
      return <FileText className="h-4 w-4 text-blue-600" />;
    default:
      return <File className="h-4 w-4 text-muted-foreground" />;
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function DocumentList({ documents, onRemove }: DocumentListProps) {
  if (documents.length === 0) return null;

  return (
    <div>
      <h3 className="text-xs font-medium text-muted-foreground mb-2 px-1">
        Documents ({documents.length})
      </h3>
      <div className="space-y-1">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent group"
          >
            {getDocIcon(doc.type)}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{doc.name}</p>
              <p className="text-[10px] text-muted-foreground">
                {formatSize(doc.size)}
                {doc.chunkCount > 0 && ` · ${doc.chunkCount} chunks`}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => onRemove(doc.id)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
