"use client";

import { GroundingSource } from "@/types";
import { ExternalLink, Globe } from "lucide-react";

interface SourceCitationsProps {
  sources: GroundingSource[];
}

export function SourceCitations({ sources }: SourceCitationsProps) {
  if (sources.length === 0) return null;

  return (
    <div className="mt-2 border-t border-border pt-2">
      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1.5">
        <Globe className="h-3 w-3" />
        <span className="font-medium">Sources</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, idx) => {
          let domain = "";
          try {
            domain = new URL(source.uri).hostname.replace("www.", "");
          } catch {
            domain = source.uri;
          }
          return (
            <a
              key={idx}
              href={source.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
              <span className="max-w-[200px] truncate">
                {source.title || domain}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
