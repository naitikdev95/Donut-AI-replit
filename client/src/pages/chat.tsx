import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  LayoutGrid,
  MessageSquarePlus,
  Plus,
  ArrowUp,
  Wind,
  Zap,
  Trash2,
  Settings,
  User,
  X,
  ImageIcon,
} from "lucide-react";
import katex from "katex";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { ChatSession, Message } from "@shared/schema";

/* ─── KaTeX Math Renderer ─────────────────────────────────────── */
function renderMath(text: string): string {
  try {
    return katex.renderToString(text, { throwOnError: false, displayMode: false });
  } catch {
    return text;
  }
}

function renderBlockMath(text: string): string {
  try {
    return katex.renderToString(text, { throwOnError: false, displayMode: true });
  } catch {
    return text;
  }
}

function MathText({ content }: { content: string }) {
  const parts: { type: "text" | "block" | "inline"; value: string }[] = [];
  let remaining = content;
  const blockRegex = /\$\$([\s\S]+?)\$\$/g;
  const inlineRegex = /\$([^$\n]+?)\$/g;

  let lastIndex = 0;
  remaining = content;

  // Process block math first
  const blockMatches: { index: number; length: number; inner: string }[] = [];
  let bm: RegExpExecArray | null;
  blockRegex.lastIndex = 0;
  while ((bm = blockRegex.exec(content)) !== null) {
    blockMatches.push({ index: bm.index, length: bm[0].length, inner: bm[1] });
  }

  if (blockMatches.length === 0 && !inlineRegex.test(content)) {
    return <span>{content}</span>;
  }

  // Mixed rendering
  const segments: JSX.Element[] = [];
  let cursor = 0;
  const allContent = content;

  // Rebuild with both block and inline math
  let buf = "";
  let i = 0;
  let key = 0;

  const flush = () => {
    if (buf) {
      // Handle inline math in buf
      const inlineParts = buf.split(/(\$[^$\n]+?\$)/g);
      inlineParts.forEach((p) => {
        if (p.startsWith("$") && p.endsWith("$") && p.length > 2) {
          const inner = p.slice(1, -1);
          segments.push(
            <span
              key={key++}
              dangerouslySetInnerHTML={{ __html: renderMath(inner) }}
              style={{ display: "inline" }}
            />
          );
        } else if (p) {
          segments.push(<span key={key++}>{p}</span>);
        }
      });
      buf = "";
    }
  };

  while (i < allContent.length) {
    if (allContent.slice(i, i + 2) === "$$") {
      flush();
      const end = allContent.indexOf("$$", i + 2);
      if (end !== -1) {
        const inner = allContent.slice(i + 2, end);
        segments.push(
          <div
            key={key++}
            className="math-block"
            dangerouslySetInnerHTML={{ __html: renderBlockMath(inner) }}
          />
        );
        i = end + 2;
      } else {
        buf += allContent[i++];
      }
    } else {
      buf += allContent[i++];
    }
    cursor++;
  }
  flush();

  return <>{segments}</>;
}

/* ─── Donut 3D Graphic ────────────────────────────────────────── */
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
        <div key={i} className="donut-speckle" style={{ top: s.top, left: s.left, animationDelay: s.delay }} />
      ))}
      <div className="donut-glow-floor" />
    </div>
  );
}

/* ─── Mode Info Dialog ────────────────────────────────────────── */
const MODE_INFO = {
  fast: {
    title: "⚡ Fast Mode",
    color: "#FF66B2",
    features: [
      "Single high-speed AI model",
      "Optimized for quick answers",
      "Great for simple questions & tasks",
      "Supports image analysis",
      "Low latency responses",
    ],
  },
  ultra: {
    title: "🔥 Ultra Mode",
    color: "#AA44FF",
    features: [
      "3 AI models run simultaneously",
      "GPT-4o (Logic & Math expert)",
      "GPT-4o (Education expert)",
      "Gemini 1.5 Pro (Science & Physics)",
      "Synthesized best-of-all answer",
      "Best for studying, science & maths",
      "Image generation support",
    ],
  },
};

function ModeDialog({
  mode,
  onClose,
}: {
  mode: "fast" | "ultra";
  onClose: (dontShow: boolean) => void;
}) {
  const [dontShow, setDontShow] = useState(false);
  const info = MODE_INFO[mode];
  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center pb-32"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={() => onClose(dontShow)}
    >
      <div
        className="rounded-2xl p-5 mx-4 w-full max-w-[340px] animate-fade-up"
        style={{ background: "#1a1a1a", border: `1px solid ${info.color}40` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-bold text-base">{info.title}</h3>
          <button onClick={() => onClose(dontShow)} className="text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <ul className="space-y-2 mb-4">
          {info.features.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
              <span style={{ color: info.color }}>•</span>
              {f}
            </li>
          ))}
        </ul>
        <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={dontShow}
            onChange={(e) => setDontShow(e.target.checked)}
            className="rounded"
          />
          Don't show again
        </label>
      </div>
    </div>
  );
}

/* ─── Message Renderer ────────────────────────────────────────── */
function MessageContent({ content }: { content: string }) {
  if (content.startsWith("__DONUT_IMG__:")) {
    const url = content.slice("__DONUT_IMG__:".length);
    return (
      <div>
        <p className="text-xs text-gray-500 mb-2">Generated image:</p>
        <img
          src={url}
          alt="AI generated"
          className="rounded-xl max-w-full"
          style={{ maxHeight: 280 }}
        />
      </div>
    );
  }
  return (
    <div className="math-content">
      <MathText content={content} />
    </div>
  );
}

/* ─── Input Box Component ─────────────────────────────────────── */
interface InputBoxProps {
  onSend: (text: string, imageBase64?: string, imageMimeType?: string) => void;
  disabled: boolean;
  mode: "fast" | "ultra";
  onModeClick: () => void;
}

function ChatInputBox({ onSend, disabled, mode, onModeClick }: InputBoxProps) {
  const [text, setText] = useState("");
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    preview: string;
  } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 96) + "px";
    }
  }, [text]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Only image files are supported.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(",")[1];
      setAttachedImage({ base64, mimeType: file.type, preview: dataUrl });
    };
    reader.readAsDataURL(file);
    // Reset file input
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = () => {
    if ((!text.trim() && !attachedImage) || disabled) return;
    onSend(
      text.trim() || "Analyze this image",
      attachedImage?.base64,
      attachedImage?.mimeType
    );
    setText("");
    setAttachedImage(null);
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
        <button
          className={`mode-toggle ${mode === "ultra" ? "ultra" : ""}`}
          onClick={onModeClick}
        >
          {mode === "fast" ? <Wind className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
          {mode === "fast" ? "Fast" : "Ultra"}
        </button>
      </div>

      {/* Attached image preview */}
      {attachedImage && (
        <div className="relative inline-block mb-2 ml-1">
          <img
            src={attachedImage.preview}
            alt="Attached"
            className="h-16 w-16 object-cover rounded-xl border-2 border-black"
          />
          <button
            onClick={() => setAttachedImage(null)}
            className="absolute -top-1 -right-1 w-5 h-5 bg-black rounded-full flex items-center justify-center"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      )}

      {/* Input box */}
      <div className="donut-input-box">
        <textarea
          ref={textareaRef}
          className="donut-input-textarea"
          placeholder={attachedImage ? "Ask about this image..." : "Ask something..."}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          rows={1}
          disabled={disabled}
        />
        <div className="flex items-center justify-between">
          <button
            onClick={() => fileRef.current?.click()}
            className="w-8 h-8 flex items-center justify-center rounded-full text-[#2a4a00] hover:bg-black/10 transition"
            title="Attach image"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            onClick={handleSubmit}
            disabled={(!text.trim() && !attachedImage) || disabled}
            className="w-9 h-9 flex items-center justify-center rounded-full text-white transition active:scale-95 disabled:opacity-40"
            style={{ background: "#000" }}
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}

/* ─── Avatars ─────────────────────────────────────────────────── */
function AvatarUser() {
  return (
    <div className="avatar-user flex-shrink-0">
      <User className="w-4 h-4 text-white" strokeWidth={2} />
    </div>
  );
}

function AvatarBot() {
  return <div className="avatar-bot flex-shrink-0" />;
}

/* ─── Suggested prompts ───────────────────────────────────────── */
const SUGGESTED = [
  "What is Information Technology",
  "When India was Independent",
  "How to make DIY flower bucket",
];

/* ─── Main Chat Page ──────────────────────────────────────────── */
export default function Chat() {
  const [, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<"fast" | "ultra">("fast");
  const [isWaiting, setIsWaiting] = useState(false);
  const [modeDialog, setModeDialog] = useState<"fast" | "ultra" | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sessions = [] } = useQuery<ChatSession[]>({
    queryKey: ["/api/chat-sessions"],
    queryFn: api.getChatSessions,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/chat-sessions", currentSessionId, "messages"],
    queryFn: () =>
      currentSessionId ? api.getMessages(currentSessionId) : Promise.resolve([]),
    enabled: !!currentSessionId,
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
    mutationFn: async ({
      sessionId,
      content,
      imageBase64,
      imageMimeType,
    }: {
      sessionId: string;
      content: string;
      imageBase64?: string;
      imageMimeType?: string;
    }) =>
      api.sendMessage(sessionId, {
        content,
        role: "user",
        mode,
        imageBase64,
        imageMimeType,
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["/api/chat-sessions", variables.sessionId, "messages"],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
      setIsWaiting(false);
    },
    onError: () => {
      setIsWaiting(false);
      toast({ title: "Failed to send message", variant: "destructive" });
    },
  });

  const handleSend = useCallback(
    async (content: string, imageBase64?: string, imageMimeType?: string) => {
      let sessionId = currentSessionId;
      if (!sessionId) {
        const s = await createSession.mutateAsync();
        sessionId = s.id;
      }
      setIsWaiting(true);
      sendMutation.mutate({ sessionId, content, imageBase64, imageMimeType });
    },
    [currentSessionId, createSession, sendMutation]
  );

  const handleModeClick = () => {
    const nextMode = mode === "fast" ? "ultra" : "fast";
    const dontShowKey = `donut_nosee_${nextMode}`;
    if (!localStorage.getItem(dontShowKey)) {
      setModeDialog(nextMode);
    } else {
      setMode(nextMode);
    }
  };

  const handleModeDialogClose = (dontShow: boolean) => {
    if (modeDialog) {
      if (dontShow) localStorage.setItem(`donut_nosee_${modeDialog}`, "1");
      setMode(modeDialog);
      setModeDialog(null);
    }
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
                  onClick={() => {
                    setCurrentSessionId(s.id);
                    setSidebarOpen(false);
                  }}
                >
                  <span
                    className="text-sm truncate flex-1"
                    style={{ color: currentSessionId === s.id ? "#A3FF33" : "white" }}
                  >
                    {s.title}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(s.id);
                    }}
                    className="ml-2 p-1 rounded-lg hover:bg-white/10 transition"
                  >
                    <Trash2 className="w-4 h-4" style={{ color: "#FF66B2" }} />
                  </button>
                </div>
              ))}
            </div>

            <div className="px-4 py-4 flex items-center justify-between border-t border-white/10">
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  setLocation("/profile");
                }}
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

          {/* Mode Dialog */}
          {modeDialog && (
            <ModeDialog mode={modeDialog} onClose={handleModeDialogClose} />
          )}

          {/* Header */}
          <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/10 transition"
            >
              <LayoutGrid className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={() => {
                setCurrentSessionId(null);
                setSidebarOpen(false);
              }}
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
                      onClick={() => handleSend(s)}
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
                  messages.map((msg) => {
                    const isUser = msg.role === "user";
                    const hasImage =
                      !isUser &&
                      msg.content.startsWith("__DONUT_IMG__:");
                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 animate-fade-up ${isUser ? "flex-row" : "flex-row-reverse"}`}
                      >
                        {isUser ? <AvatarUser /> : <AvatarBot />}
                        <div className={isUser ? "bubble-user" : hasImage ? "bubble-bot-img" : "bubble-bot"}>
                          <MessageContent content={msg.content} />
                        </div>
                      </div>
                    );
                  })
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
              onModeClick={handleModeClick}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
