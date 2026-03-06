"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SendHorizonal, Square, Globe } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop: () => void;
  isLoading: boolean;
  enableWebSearch: boolean;
  onToggleWebSearch: (enabled: boolean) => void;
  showWebSearch?: boolean;
}

export function ChatInput({
  onSend,
  onStop,
  isLoading,
  enableWebSearch,
  onToggleWebSearch,
  showWebSearch = true,
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + "px";
    }
  }, [input]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="shrink-0 border-t border-border bg-background p-4">
      <div className="mx-auto max-w-3xl">
        {showWebSearch && (
          <div className="flex items-center gap-2 mb-2">
            <Globe className="h-3.5 w-3.5 text-muted-foreground" />
            <label className="text-xs text-muted-foreground cursor-pointer select-none">
              Web Search
            </label>
            <Switch
              checked={enableWebSearch}
              onCheckedChange={onToggleWebSearch}
              className="scale-75"
            />
          </div>
        )}

        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            className="flex-1 resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[44px] max-h-[200px]"
            rows={1}
            disabled={isLoading}
          />
          {isLoading ? (
            <Button
              onClick={onStop}
              variant="destructive"
              size="icon"
              className="h-11 w-11 rounded-xl shrink-0"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSend}
              disabled={!input.trim()}
              size="icon"
              className="h-11 w-11 rounded-xl shrink-0"
            >
              <SendHorizonal className="h-4 w-4" />
            </Button>
          )}
        </div>

        <p className="text-[10px] text-muted-foreground/60 text-center mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
