import { apiRequest } from "./queryClient";
import type { ChatSession, Message, InsertChatSession, InsertMessage } from "@shared/schema";

export const api = {
  // Chat Sessions
  getChatSessions: async (): Promise<ChatSession[]> => {
    const res = await apiRequest("GET", "/api/chat-sessions");
    return res.json();
  },

  getChatSession: async (id: string): Promise<ChatSession> => {
    const res = await apiRequest("GET", `/api/chat-sessions/${id}`);
    return res.json();
  },

  createChatSession: async (session: InsertChatSession): Promise<ChatSession> => {
    const res = await apiRequest("POST", "/api/chat-sessions", session);
    return res.json();
  },

  updateChatSession: async (id: string, updates: Partial<ChatSession>): Promise<ChatSession> => {
    const res = await apiRequest("PATCH", `/api/chat-sessions/${id}`, updates);
    return res.json();
  },

  deleteChatSession: async (id: string): Promise<void> => {
    await apiRequest("DELETE", `/api/chat-sessions/${id}`);
  },

  // Messages
  getMessages: async (sessionId: string): Promise<Message[]> => {
    const res = await apiRequest("GET", `/api/chat-sessions/${sessionId}/messages`);
    return res.json();
  },

  sendMessage: async (sessionId: string, message: Omit<InsertMessage, "sessionId">): Promise<Message[]> => {
    const res = await apiRequest("POST", `/api/chat-sessions/${sessionId}/messages`, message);
    return res.json();
  },

  clearMessages: async (sessionId: string): Promise<void> => {
    await apiRequest("DELETE", `/api/chat-sessions/${sessionId}/messages`);
  },
};
