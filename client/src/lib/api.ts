import { apiRequest } from "./queryClient";
import type { ChatSession, Message, InsertChatSession } from "@shared/schema";

export const api = {
  getChatSessions: async (): Promise<ChatSession[]> => {
    const res = await apiRequest("GET", "/api/chat-sessions");
    return res.json();
  },

  createChatSession: async (session: InsertChatSession): Promise<ChatSession> => {
    const res = await apiRequest("POST", "/api/chat-sessions", session);
    return res.json();
  },

  deleteChatSession: async (id: string): Promise<void> => {
    await apiRequest("DELETE", `/api/chat-sessions/${id}`);
  },

  getMessages: async (sessionId: string): Promise<Message[]> => {
    const res = await apiRequest("GET", `/api/chat-sessions/${sessionId}/messages`);
    return res.json();
  },

  sendMessage: async (
    sessionId: string,
    payload: {
      content: string;
      role: "user" | "assistant";
      mode?: string;
      imageBase64?: string;
      imageMimeType?: string;
    }
  ): Promise<Message[]> => {
    const res = await apiRequest("POST", `/api/chat-sessions/${sessionId}/messages`, payload);
    return res.json();
  },
};
