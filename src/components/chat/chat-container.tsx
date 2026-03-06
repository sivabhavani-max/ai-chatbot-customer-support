"use client";

import { useEffect, useRef } from "react";
import { ChatMessage as ChatMessageType } from "@/types";
import { ChatMessage } from "./chat-message";
import { ChatInput } from "./chat-input";
import { TypingIndicator } from "./typing-indicator";
import { Bot, MessageSquare, Upload, Globe } from "lucide-react";

interface ChatContainerProps {
  messages: ChatMessageType[];
  isLoading: boolean;
  enableWebSearch: boolean;
  onToggleWebSearch: (enabled: boolean) => void;
  onSendMessage: (message: string) => void;
  onStopGeneration: () => void;
  showWebSearch?: boolean;
}

function WelcomeScreen({ onSend }: { onSend: (msg: string) => void }) {
  const suggestions = [
    "How can I return a product?",
    "What are your shipping options?",
    "Tell me about your refund policy",
    "How do I track my order?",
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary mb-6">
        <Bot className="h-8 w-8 text-primary-foreground" />
      </div>
      <h2 className="text-2xl font-semibold mb-2">AI Customer Support</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        Ask me anything! I can help with your questions, analyze uploaded
        documents, and search the web for the latest information.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            onClick={() => onSend(suggestion)}
            className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-left hover:bg-accent transition-colors"
          >
            <MessageSquare className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>{suggestion}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-6 mt-8 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Upload className="h-3.5 w-3.5" />
          Upload documents
        </div>
        <div className="flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          Web search
        </div>
      </div>
    </div>
  );
}

export function ChatContainer({
  messages,
  isLoading,
  enableWebSearch,
  onToggleWebSearch,
  onSendMessage,
  onStopGeneration,
  showWebSearch = true,
}: ChatContainerProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto min-h-0">
        {messages.length === 0 ? (
          <WelcomeScreen onSend={onSendMessage} />
        ) : (
          <div className="max-w-3xl mx-auto py-4">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isLoading &&
              messages[messages.length - 1]?.role === "model" &&
              messages[messages.length - 1]?.content === "" && (
                <TypingIndicator />
              )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <ChatInput
        onSend={onSendMessage}
        onStop={onStopGeneration}
        isLoading={isLoading}
        enableWebSearch={enableWebSearch}
        onToggleWebSearch={onToggleWebSearch}
        showWebSearch={showWebSearch}
      />
    </div>
  );
}
