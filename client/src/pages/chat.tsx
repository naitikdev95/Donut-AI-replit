import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { LayoutGrid, MessageSquarePlus, Plus, ArrowUp, Wind, Zap, Trash2, Settings, User } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { ChatSession, Message } from "@shared/schema";

const SUGGESTED = [
  "What is Information Technology",
  "When India was Independent",
  "How to make DIY flower bucket",
];

function DonutGraphic() {
  const speckles = [
    { top: "12%", left: "28%", delay: "0s" },
    { top: "22%", left: "62%", delay: "0.4s" },
    { top: "38%", left: "18%", delay: "0.8s" },
    { top: "55%", left: "70%", delay: "0.2s" },
    { top: "70%", left: "30%", delay: "0.6s" },
    { top: "15%", left: "50%", delay: "1s" },
    { top: "80%", left: "55%", delay: "0.3s" },
    { top: "45%", left: "82%", delay: "0.7s" },
  ];

  return (
    <div className="donut-3d-container">
      <div className="donut-3d-ring" />
      {speckles.map((s, i) => (
        <div
          key={i}
          className="donut-speckle"
          style={{ top: s.top, left: s.left, animationDelay: s.delay }}
        />
      ))}
      <div className="donut-glow-floor" />
    </div>
  );
}

function AvatarUser() {
  return (
    <div className="avatar-user">
      <User className="w-4 h-4 text-white" strokeWidth={2} />
    </div>
  );
}

function AvatarBot() {
  return <div className="avatar-bot" />;
}

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled: boolean;
  mode: "fast" | "ultra";
  onToggleMode: () => void;
}

function ChatInputBox({ onSend, disabled, mode, onToggleMode }: ChatInputProps) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 96) + "px";
    }
  }, [text]);

  const handleSubmit = () => {
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText("");
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="px-3 pb-4 pt-1">
      {/* Mode toggle */}
      <div className="flex justify-end mb-2">
        <button className={`mode-toggle ${mode === "ultra" ? "ultra" : ""}`} onClick={onToggleMode}>
          {mode === "fast" ? <Wind className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
          {mode === "fast" ? "Fast" : "Ultra"}
        </button>
      </div>

      {/* Input box */}
      <div className="donut-input-box">
        <textarea
          ref={textareaRef}
          className="donut-input-textarea"
          placeholder="Ask something..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          rows={1}
          disabled={disabled}
        />
        <div className="flex items-center justify-between">
          <button className="w-8 h-8 flex items-center justify-center rounded-full text-[#2a4a00] hover:bg-black/10 transition text-lg font-bold">
            <Plus className="w-5 h-5" />
          </button>
          <button
            onClick={handleSubmit}
            disabled={!text.trim() || disabled}
            className="w-9 h-9 flex items-center justify-center rounded-full text-white transition active:scale-95 disabled:opacity-40"
            style={{ background: "#000" }}
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Chat() {
  const [, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<"fast" | "ultra">("fast");
  const [isWaiting, setIsWaiting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sessions = [] } = useQuery<ChatSession[]>({
    queryKey: ["/api/chat-sessions"],
    queryFn: api.getChatSessions,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/chat-sessions", currentSessionId, "messages"],
    queryFn: () => currentSessionId ? api.getMessages(currentSessionId) : Promise.resolve([]),
    enabled: !!currentSessionId,
    refetchInterval: isWaiting ? 1000 : false,
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isWaiting]);

  const createSession = useMutation({
    mutationFn: () => api.createChatSession({ title: "New Chat", model: "gpt-4o" }),
    onSuccess: (s) => {
      setCurrentSessionId(s.id);
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteChatSession,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
      if (currentSessionId === id) setCurrentSessionId(null);
    },
    onError: () => toast({ title: "Failed to delete chat", variant: "destructive" }),
  });

  const sendMutation = useMutation({
    mutationFn: ({ sessionId, content }: { sessionId: string; content: string }) =>
      api.sendMessage(sessionId, { content, role: "user", mode }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions", currentSessionId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
      setIsWaiting(false);
    },
    onError: () => {
      setIsWaiting(false);
      toast({ title: "Failed to send message", variant: "destructive" });
    },
  });

  const handleSend = async (text: string) => {
    let sessionId = currentSessionId;
    if (!sessionId) {
      const s = await createSession.mutateAsync();
      sessionId = s.id;
    }
    setIsWaiting(true);
    sendMutation.mutate({ sessionId, content: text });
  };

  const handleSuggest = (prompt: string) => handleSend(prompt);

  const handleNewChat = () => {
    setCurrentSessionId(null);
    setSidebarOpen(false);
  };

  const isActive = !!currentSessionId;

  return (
    <div className="donut-outer">
      <div className="donut-gradient-border">
        <div className="donut-app">
          {/* Sidebar Overlay */}
          {sidebarOpen && (
            <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
          )}

          {/* Sidebar Panel */}
          <div className={`sidebar-panel ${sidebarOpen ? "open" : ""}`}>
            <div className="px-5 pt-6 pb-2">
              <p className="text-[#A3FF33] text-xl font-bold">History</p>
              <div className="h-px bg-white/10 mt-3" />
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
              {sessions.length === 0 && (
                <p className="text-gray-500 text-sm text-center mt-6">No chats yet</p>
              )}
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between px-3 py-3 rounded-xl cursor-pointer hover:bg-white/5 transition"
                  onClick={() => { setCurrentSessionId(s.id); setSidebarOpen(false); }}
                >
                  <span className="text-white text-sm truncate flex-1">{s.title}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(s.id); }}
                    className="ml-2 p-1 rounded-lg hover:bg-white/10 transition"
                  >
                    <Trash2 className="w-4 h-4" style={{ color: "#FF66B2" }} />
                  </button>
                </div>
              ))}
            </div>

            {/* Sidebar Footer */}
            <div className="px-4 py-4 flex items-center justify-between">
              <button
                onClick={() => { setSidebarOpen(false); setLocation("/profile"); }}
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ background: "#FF66B2" }}
              >
                <User className="w-5 h-5 text-white" />
              </button>
              <button className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition">
                <Settings className="w-5 h-5 text-gray-400" />
              </button>
            </div>
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/10 transition"
            >
              <LayoutGrid className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={handleNewChat}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/10 transition"
            >
              <MessageSquarePlus className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Main Content */}
          <div className="flex-1 overflow-y-auto px-4">
            {!isActive ? (
              /* Empty/Home State */
              <div className="flex flex-col h-full py-4">
                <div className="flex-1 flex flex-col items-center justify-center gap-4">
                  <DonutGraphic />
                  <h1 className="text-white text-3xl font-bold tracking-wide mt-2">Donut</h1>
                </div>
                <div className="space-y-2 pb-2">
                  {SUGGESTED.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggest(s)}
                      className="w-full text-left text-gray-400 text-sm hover:text-gray-200 transition py-1"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Active Chat */
              <div className="flex flex-col min-h-full py-3 gap-4">
                {messagesLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="flex gap-1">
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 animate-fade-up ${msg.role === "user" ? "flex-row" : "flex-row-reverse"}`}
                    >
                      {msg.role === "user" ? <AvatarUser /> : <AvatarBot />}
                      <div className={msg.role === "user" ? "bubble-user" : "bubble-bot"}>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))
                )}

                {isWaiting && (
                  <div className="flex items-end gap-2 flex-row-reverse animate-fade-up">
                    <AvatarBot />
                    <div className="bubble-bot">
                      <div className="flex gap-1 py-1">
                        <div className="typing-dot" />
                        <div className="typing-dot" />
                        <div className="typing-dot" />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="flex-shrink-0">
            <ChatInputBox
              onSend={handleSend}
              disabled={isWaiting || sendMutation.isPending}
              mode={mode}
              onToggleMode={() => setMode((m) => (m === "fast" ? "ultra" : "fast"))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
