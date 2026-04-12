import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertChatSessionSchema, insertMessageSchema } from "@shared/schema";
import {
  generateChatResponse,
  generateChatTitle,
  isImageGenerationRequest,
  generateImage,
} from "./services/openai";
import { analyzeImageWithGemini, isGeminiAvailable } from "./services/gemini";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/chat-sessions", async (req, res) => {
    try {
      const sessions = await storage.getChatSessions();
      res.json(sessions);
    } catch {
      res.status(500).json({ message: "Failed to fetch chat sessions" });
    }
  });

  app.get("/api/chat-sessions/:id", async (req, res) => {
    try {
      const session = await storage.getChatSession(req.params.id);
      if (!session) return res.status(404).json({ message: "Chat session not found" });
      res.json(session);
    } catch {
      res.status(500).json({ message: "Failed to fetch chat session" });
    }
  });

  app.post("/api/chat-sessions", async (req, res) => {
    try {
      const validatedData = insertChatSessionSchema.parse(req.body);
      const session = await storage.createChatSession(validatedData);
      res.status(201).json(session);
    } catch {
      res.status(400).json({ message: "Invalid chat session data" });
    }
  });

  app.patch("/api/chat-sessions/:id", async (req, res) => {
    try {
      const session = await storage.updateChatSession(req.params.id, req.body);
      if (!session) return res.status(404).json({ message: "Chat session not found" });
      res.json(session);
    } catch {
      res.status(500).json({ message: "Failed to update chat session" });
    }
  });

  app.delete("/api/chat-sessions/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteChatSession(req.params.id);
      if (!deleted) return res.status(404).json({ message: "Chat session not found" });
      res.json({ message: "Chat session deleted successfully" });
    } catch {
      res.status(500).json({ message: "Failed to delete chat session" });
    }
  });

  app.get("/api/chat-sessions/:sessionId/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages(req.params.sessionId);
      res.json(messages);
    } catch {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/chat-sessions/:sessionId/messages", async (req, res) => {
    try {
      const { content, role } = insertMessageSchema.parse({
        ...req.body,
        sessionId: req.params.sessionId,
      });
      const mode: string = req.body.mode || "fast";
      const imageBase64: string | undefined = req.body.imageBase64;
      const imageMimeType: string = req.body.imageMimeType || "image/jpeg";

      // Save user message
      const userMessage = await storage.createMessage({
        sessionId: req.params.sessionId,
        content,
        role: role as "user" | "assistant",
      });

      // Auto-generate title on first message
      const allMessages = await storage.getMessages(req.params.sessionId);
      if (allMessages.length === 1 && role === "user") {
        try {
          const title = await generateChatTitle(content);
          await storage.updateChatSession(req.params.sessionId, { title });
        } catch {}
      }

      if (role !== "user") {
        return res.status(201).json([userMessage]);
      }

      try {
        let aiResponse = "";

        // 1. If user attached an image — analyze it
        if (imageBase64 && isGeminiAvailable()) {
          const geminiMessages = allMessages
            .slice(0, -1)
            .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
          aiResponse = await analyzeImageWithGemini(
            imageBase64,
            imageMimeType,
            content,
            geminiMessages
          );
        }
        // 2. Image generation request
        else if (isImageGenerationRequest(content)) {
          const imageUrl = await generateImage(content);
          if (imageUrl) {
            aiResponse = `__DONUT_IMG__:${imageUrl}`;
          } else if (isGeminiAvailable()) {
            // Gemini can't generate images, describe instead
            const convHistory = allMessages.map((m) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            }));
            aiResponse = await generateChatResponse(convHistory, mode);
          } else {
            aiResponse =
              "Image generation requires a valid DALL-E API key. I can describe what the image would look like instead — just ask!";
          }
        }
        // 3. Regular text response
        else {
          const conversationHistory = allMessages.map((msg) => ({
            role: msg.role as "user" | "assistant",
            content: msg.content,
          }));
          aiResponse = await generateChatResponse(conversationHistory, mode);
        }

        const aiMessage = await storage.createMessage({
          sessionId: req.params.sessionId,
          content: aiResponse,
          role: "assistant",
        });

        res.status(201).json([userMessage, aiMessage]);
      } catch (aiError: unknown) {
        console.error("AI response error:", aiError);
        const errMsg =
          aiError instanceof Error
            ? aiError.message
            : "Failed to generate response. Check your API keys.";
        const errMessage = await storage.createMessage({
          sessionId: req.params.sessionId,
          content: `⚠️ ${errMsg}`,
          role: "assistant",
        });
        res.status(201).json([userMessage, errMessage]);
      }
    } catch {
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  app.delete("/api/chat-sessions/:sessionId/messages", async (req, res) => {
    try {
      await storage.deleteMessages(req.params.sessionId);
      res.json({ message: "Messages cleared successfully" });
    } catch {
      res.status(500).json({ message: "Failed to clear messages" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
