"use client";

import { useState, useEffect } from "react";
import { ChatContainer } from "@/components/chat/chat-container";
import { Sidebar } from "@/components/sidebar/sidebar";
import { useChat } from "@/hooks/use-chat";
import { useDocuments } from "@/hooks/use-documents";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";

export default function Home() {
  const chat = useChat();
  const docs = useDocuments();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [provider, setProvider] = useState<string>("gemini");

  useEffect(() => {
    fetch("/api/provider")
      .then((r) => r.json())
      .then((data) => setProvider(data.provider))
      .catch(() => {});
  }, []);

  const handleNewChat = () => {
    chat.clearChat();
    setSidebarOpen(false);
  };

  const sidebarContent = (
    <Sidebar
      documents={docs.documents}
      isUploading={docs.isUploading}
      uploadError={docs.uploadError}
      onUpload={docs.uploadDocument}
      onRemoveDocument={docs.removeDocument}
      onClearChat={chat.clearChat}
      onNewChat={handleNewChat}
    />
  );

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:block w-[280px] shrink-0 h-full overflow-hidden border-r border-border">
        {sidebarContent}
      </div>

      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-3 left-3 z-50 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[280px] p-0">
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Chat area */}
      <main className="flex-1 min-w-0 h-full overflow-hidden">
        <ChatContainer
          messages={chat.messages}
          isLoading={chat.isLoading}
          enableWebSearch={chat.enableWebSearch}
          onToggleWebSearch={chat.setEnableWebSearch}
          onSendMessage={chat.sendMessage}
          onStopGeneration={chat.stopGeneration}
          showWebSearch={provider === "gemini"}
        />
      </main>
    </div>
  );
}
