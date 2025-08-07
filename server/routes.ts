import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertChatSessionSchema, insertMessageSchema } from "@shared/schema";
import { generateChatResponse, generateChatTitle } from "./services/openai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all chat sessions
  app.get("/api/chat-sessions", async (req, res) => {
    try {
      const sessions = await storage.getChatSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chat sessions" });
    }
  });

  // Get a specific chat session
  app.get("/api/chat-sessions/:id", async (req, res) => {
    try {
      const session = await storage.getChatSession(req.params.id);
      if (!session) {
        return res.status(404).json({ message: "Chat session not found" });
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chat session" });
    }
  });

  // Create a new chat session
  app.post("/api/chat-sessions", async (req, res) => {
    try {
      const validatedData = insertChatSessionSchema.parse(req.body);
      const session = await storage.createChatSession(validatedData);
      res.status(201).json(session);
    } catch (error) {
      res.status(400).json({ message: "Invalid chat session data" });
    }
  });

  // Update a chat session
  app.patch("/api/chat-sessions/:id", async (req, res) => {
    try {
      const session = await storage.updateChatSession(req.params.id, req.body);
      if (!session) {
        return res.status(404).json({ message: "Chat session not found" });
      }
      res.json(session);
    } catch (error) {
      res.status(500).json({ message: "Failed to update chat session" });
    }
  });

  // Delete a chat session
  app.delete("/api/chat-sessions/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteChatSession(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Chat session not found" });
      }
      res.json({ message: "Chat session deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete chat session" });
    }
  });

  // Get messages for a chat session
  app.get("/api/chat-sessions/:sessionId/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages(req.params.sessionId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Send a message and get AI response
  app.post("/api/chat-sessions/:sessionId/messages", async (req, res) => {
    try {
      const { content, role } = insertMessageSchema.parse({
        ...req.body,
        sessionId: req.params.sessionId,
      });

      // Create user message
      const userMessage = await storage.createMessage({
        sessionId: req.params.sessionId,
        content,
        role: role as "user" | "assistant",
      });

      // If this is the first message in the session, generate a title
      const allMessages = await storage.getMessages(req.params.sessionId);
      if (allMessages.length === 1 && role === "user") {
        const title = await generateChatTitle(content);
        await storage.updateChatSession(req.params.sessionId, { title });
      }

      // Generate AI response if user message
      if (role === "user") {
        try {
          // Get session to know which model to use
          const session = await storage.getChatSession(req.params.sessionId);
          const model = session?.model || "gpt-4o";

          // Prepare conversation history for AI
          const conversationHistory = allMessages.map(msg => ({
            role: msg.role as "user" | "assistant",
            content: msg.content,
          }));

          // Generate AI response
          const aiResponse = await generateChatResponse(conversationHistory, model);

          // Save AI response
          const aiMessage = await storage.createMessage({
            sessionId: req.params.sessionId,
            content: aiResponse,
            role: "assistant",
          });

          res.status(201).json([userMessage, aiMessage]);
        } catch (aiError) {
          console.error("AI response error:", aiError);
          res.status(201).json([userMessage]); // Return user message even if AI fails
        }
      } else {
        res.status(201).json([userMessage]);
      }
    } catch (error) {
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  // Clear messages from a chat session
  app.delete("/api/chat-sessions/:sessionId/messages", async (req, res) => {
    try {
      await storage.deleteMessages(req.params.sessionId);
      res.json({ message: "Messages cleared successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to clear messages" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
