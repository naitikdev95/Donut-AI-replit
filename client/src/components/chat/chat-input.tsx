import { useState, useRef, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Paperclip, Send } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface ChatInputProps {
  sessionId: string | null;
  onTypingStart: () => void;
  onTypingEnd: () => void;
}

export function ChatInput({ sessionId, onTypingStart, onTypingEnd }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sendMessageMutation = useMutation({
    mutationFn: (content: string) => {
      if (!sessionId) throw new Error("No session selected");
      onTypingStart();
      return api.sendMessage(sessionId, { content, role: "user" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions", sessionId, "messages"] });
      setMessage("");
      onTypingEnd();
    },
    onError: (error) => {
      onTypingEnd();
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 128) + "px";
    }
  }, [message]);

  const handleSubmit = () => {
    if (!message.trim() || !sessionId || sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(message.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileAttach = () => {
    toast({ title: "File upload coming soon!" });
  };

  return (
    <div className="flex-shrink-0 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="relative">
          {/* Input Container */}
          <div className="flex items-end space-x-4">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message here... (Ctrl+Enter to send)"
                className="resize-none pr-12 bg-gray-50 dark:bg-slate-700 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all min-h-[48px] max-h-32"
                rows={1}
                disabled={!sessionId || sendMessageMutation.isPending}
              />
              
              {/* Attachment Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleFileAttach}
                className="absolute right-3 bottom-3 p-1 h-auto text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                title="Attach file"
                disabled={!sessionId}
              >
                <Paperclip className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Send Button */}
            <Button
              onClick={handleSubmit}
              disabled={!message.trim() || !sessionId || sendMessageMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white p-3 rounded-xl transition-colors flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Input Footer */}
          <div className="flex items-center justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center space-x-4">
              <span>{message.length} characters</span>
              <span>Ctrl+Enter to send</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <div className={`w-2 h-2 rounded-full ${sessionId ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span>{sessionId ? 'Ready' : 'No chat selected'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
