import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Menu, Star, Share } from "lucide-react";
import { Sidebar } from "@/components/chat/sidebar";
import { ChatMessages } from "@/components/chat/chat-messages";
import { ChatInput } from "@/components/chat/chat-input";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function Chat() {
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState("gpt-4o");
  const [isTyping, setIsTyping] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createSessionMutation = useMutation({
    mutationFn: () => api.createChatSession({
      title: "New Chat",
      model: selectedModel,
    }),
    onSuccess: (session) => {
      setCurrentSessionId(session.id);
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
      setSidebarOpen(false); // Close sidebar on mobile after creating chat
    },
    onError: () => {
      toast({
        title: "Failed to create new chat",
        variant: "destructive",
      });
    },
  });

  const handleNewChat = () => {
    createSessionMutation.mutate();
  };

  const handleSessionSelect = (sessionId: string) => {
    setCurrentSessionId(sessionId);
    setSidebarOpen(false); // Close sidebar on mobile after selecting
  };

  const handleShareChat = () => {
    if (currentSessionId) {
      toast({ title: "Share link copied to clipboard" });
    }
  };

  const handleStarChat = () => {
    if (currentSessionId) {
      toast({ title: "Chat starred" });
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-slate-900">
      <Sidebar
        currentSessionId={currentSessionId}
        onSessionSelect={handleSessionSelect}
        onNewChat={handleNewChat}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="flex-shrink-0 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden"
              >
                <Menu className="w-4 h-4" />
              </Button>
              <div>
                <h2 className="font-semibold text-lg">
                  {currentSessionId ? "AI Chat Session" : "AI Chat"}
                </h2>
                <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>{selectedModel === "gpt-4o" ? "GPT-4 Turbo" : selectedModel}</span>
                  </div>
                  {currentSessionId && (
                    <>
                      <span>•</span>
                      <span>Active chat</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            
            {currentSessionId && (
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleShareChat}
                  title="Share chat"
                >
                  <Share className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleStarChat}
                  title="Star chat"
                >
                  <Star className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                </Button>
              </div>
            )}
          </div>
        </div>

        <ChatMessages 
          sessionId={currentSessionId} 
          isTyping={isTyping}
        />

        <ChatInput
          sessionId={currentSessionId}
          onTypingStart={() => setIsTyping(true)}
          onTypingEnd={() => setIsTyping(false)}
        />
      </div>
    </div>
  );
}
