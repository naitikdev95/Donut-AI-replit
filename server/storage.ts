import { type ChatSession, type InsertChatSession, type Message, type InsertMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Chat Sessions
  getChatSessions(): Promise<ChatSession[]>;
  getChatSession(id: string): Promise<ChatSession | undefined>;
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  updateChatSession(id: string, updates: Partial<ChatSession>): Promise<ChatSession | undefined>;
  deleteChatSession(id: string): Promise<boolean>;

  // Messages
  getMessages(sessionId: string): Promise<Message[]>;
  getMessage(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  deleteMessages(sessionId: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private chatSessions: Map<string, ChatSession>;
  private messages: Map<string, Message>;

  constructor() {
    this.chatSessions = new Map();
    this.messages = new Map();
  }

  // Chat Sessions
  async getChatSessions(): Promise<ChatSession[]> {
    const sessions = Array.from(this.chatSessions.values());
    return sessions.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async getChatSession(id: string): Promise<ChatSession | undefined> {
    return this.chatSessions.get(id);
  }

  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const id = randomUUID();
    const now = new Date();
    const session: ChatSession = {
      ...insertSession,
      model: insertSession.model || "gpt-4o",
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.chatSessions.set(id, session);
    return session;
  }

  async updateChatSession(id: string, updates: Partial<ChatSession>): Promise<ChatSession | undefined> {
    const existing = this.chatSessions.get(id);
    if (!existing) return undefined;

    const updated: ChatSession = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.chatSessions.set(id, updated);
    return updated;
  }

  async deleteChatSession(id: string): Promise<boolean> {
    const deleted = this.chatSessions.delete(id);
    if (deleted) {
      // Also delete all messages in this session
      await this.deleteMessages(id);
    }
    return deleted;
  }

  // Messages
  async getMessages(sessionId: string): Promise<Message[]> {
    const sessionMessages = Array.from(this.messages.values())
      .filter(message => message.sessionId === sessionId);
    return sessionMessages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      timestamp: new Date(),
    };
    this.messages.set(id, message);

    // Update session's updatedAt timestamp
    const session = this.chatSessions.get(insertMessage.sessionId);
    if (session) {
      await this.updateChatSession(session.id, { updatedAt: new Date() });
    }

    return message;
  }

  async deleteMessages(sessionId: string): Promise<boolean> {
    const messagesToDelete = Array.from(this.messages.entries())
      .filter(([, message]) => message.sessionId === sessionId);
    
    messagesToDelete.forEach(([id]) => {
      this.messages.delete(id);
    });

    return messagesToDelete.length > 0;
  }
}

export const storage = new MemStorage();
