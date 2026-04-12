import OpenAI from "openai";
import {
  generateGeminiResponse,
  generateGeminiFast,
  isGeminiAvailable,
  type GeminiMessage,
} from "./gemini";

const apiKey = process.env.OPENAI_API_KEY || "";
const isOpenRouter = apiKey.startsWith("sk-or-");
const hasOpenAI = !!apiKey;

const openai = hasOpenAI
  ? new OpenAI({
      apiKey,
      ...(isOpenRouter && { baseURL: "https://openrouter.ai/api/v1" }),
    })
  : null;

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

const FAST_MODEL = isOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini";
const ULTRA_MODEL = isOpenRouter ? "openai/gpt-4o" : "gpt-4o";
const TITLE_MODEL = isOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini";
const IMAGE_MODEL = isOpenRouter ? "openai/dall-e-3" : "dall-e-3";

const MATH_SYSTEM = `You are Donut, a helpful AI assistant. 
Format ALL mathematical, physics, and chemistry equations using LaTeX notation:
- Inline equations: $equation$ (e.g., $E = mc^2$, $F = ma$, $v = u + at$)
- Block/display equations: $$equation$$ on its own line
- Always use proper LaTeX: \\frac{a}{b}, \\sqrt{x}, \\int, \\sum, \\alpha, \\beta, \\Delta, etc.
- Example: The quadratic formula is $$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$
Be clear, educational, and thorough.`;

function toGeminiMessages(messages: ChatMessage[]): GeminiMessage[] {
  return messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
}

// Detect if user wants to generate an image
export function isImageGenerationRequest(content: string): boolean {
  const lower = content.toLowerCase();
  const generateWords = ["generate", "create", "make", "draw", "produce", "design"];
  const imageWords = ["image", "picture", "photo", "illustration", "artwork", "painting", "diagram"];
  return generateWords.some((g) => lower.includes(g)) && imageWords.some((i) => lower.includes(i));
}

export async function generateImage(prompt: string): Promise<string | null> {
  if (!openai) return null;
  try {
    const response = await openai.images.generate({
      model: IMAGE_MODEL,
      prompt,
      n: 1,
      size: "1024x1024",
    });
    return response.data?.[0]?.url || null;
  } catch (err) {
    console.error("Image generation error:", err);
    return null;
  }
}

async function callOpenAI(
  messages: ChatMessage[],
  model: string,
  temperature: number,
  maxTokens: number
): Promise<string> {
  if (!openai) throw new Error("OpenAI not configured");
  const response = await openai.chat.completions.create({
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  });
  return response.choices[0].message.content || "";
}

export async function generateFastResponse(messages: ChatMessage[]): Promise<string> {
  // Try OpenAI/OpenRouter first, then Gemini fallback
  if (openai) {
    try {
      return await callOpenAI(
        [{ role: "system", content: MATH_SYSTEM }, ...messages],
        FAST_MODEL,
        0.7,
        1000
      );
    } catch (err) {
      console.error("OpenAI fast error, falling back to Gemini:", err);
    }
  }
  // Fallback to Gemini
  if (isGeminiAvailable()) {
    return await generateGeminiFast(toGeminiMessages(messages));
  }
  throw new Error("No AI service available. Please check your API keys.");
}

export async function generateUltraResponse(messages: ChatMessage[]): Promise<string> {
  const geminiMessages = toGeminiMessages(messages);
  const results: string[] = [];

  // Fire all available models in parallel
  const promises: Promise<string>[] = [];

  if (openai) {
    promises.push(
      callOpenAI(
        [
          {
            role: "system",
            content:
              "You are an expert in logical reasoning and mathematics. " +
              "Provide step-by-step reasoning with full mathematical precision. " +
              "Use LaTeX for all equations: inline $...$ and block $$...$$.",
          },
          ...messages,
        ],
        ULTRA_MODEL,
        0.3,
        1200
      ).catch((e) => { console.error("Ultra model 1 error:", e); return ""; }),

      callOpenAI(
        [
          {
            role: "system",
            content:
              "You are a comprehensive educational expert. " +
              "Provide thorough explanations with examples, context, and real-world applications. " +
              "Use LaTeX for equations: inline $...$ and block $$...$$.",
          },
          ...messages,
        ],
        ULTRA_MODEL,
        0.6,
        1200
      ).catch((e) => { console.error("Ultra model 2 error:", e); return ""; })
    );
  }

  if (isGeminiAvailable()) {
    promises.push(
      generateGeminiResponse(
        geminiMessages,
        "You are a world-class science, physics, chemistry, and mathematics expert. " +
        "Provide comprehensive, highly accurate insights with clear explanations. " +
        "Format all equations using LaTeX: inline $...$ and block $$...$$ on its own line. " +
        "Focus on deep understanding, correctness, and educational value."
      ).catch((e) => { console.error("Gemini ultra error:", e); return ""; })
    );
  }

  if (promises.length === 0) {
    throw new Error("No AI service available. Please check your API keys.");
  }

  const settled = await Promise.all(promises);
  const validResults = settled.filter(Boolean);

  if (validResults.length === 0) {
    throw new Error("All AI models failed. Please check your API keys.");
  }

  if (validResults.length === 1) {
    return validResults[0];
  }

  // Synthesize all responses into one best answer
  const lastUserMessage =
    [...messages].reverse().find((m) => m.role === "user")?.content || "";

  const synthPrompt = validResults
    .map((r, i) => `Expert Response ${i + 1}:\n${r}`)
    .join("\n\n---\n\n");

  // Try OpenAI synth first, then Gemini
  const synthMessages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are Donut's synthesis AI. Combine multiple expert responses into ONE unified, highly accurate answer. " +
        "Remove redundancy. Keep the best insights from each expert. " +
        "Use LaTeX for ALL equations: inline $...$ and block $$...$$ on its own line. " +
        "Structure the response clearly with proper headings when helpful.",
    },
    {
      role: "user",
      content: `Original question: "${lastUserMessage}"\n\n${synthPrompt}\n\nSynthesize into the best possible unified answer:`,
    },
  ];

  if (openai) {
    try {
      return await callOpenAI(synthMessages, FAST_MODEL, 0.4, 1500);
    } catch {}
  }

  if (isGeminiAvailable()) {
    return await generateGeminiResponse(
      toGeminiMessages(synthMessages),
      "Synthesize the expert responses into one clear, accurate, educational answer."
    );
  }

  return validResults[0];
}

export async function generateChatResponse(
  messages: ChatMessage[],
  mode: string = "fast"
): Promise<string> {
  try {
    if (mode === "ultra") {
      return await generateUltraResponse(messages);
    }
    return await generateFastResponse(messages);
  } catch (error) {
    console.error("AI response error:", error);
    throw error;
  }
}

export async function generateChatTitle(firstMessage: string): Promise<string> {
  try {
    if (openai) {
      const response = await openai.chat.completions.create({
        model: TITLE_MODEL,
        messages: [
          {
            role: "system",
            content:
              "Generate a short, descriptive title (max 5 words) for a chat. Return only the title.",
          },
          { role: "user", content: firstMessage },
        ],
        temperature: 0.5,
        max_tokens: 15,
      });
      return response.choices[0].message.content?.trim() || "New Chat";
    }
    if (isGeminiAvailable()) {
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
      const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
      const result = await model.generateContent(
        `Generate a short title (max 5 words) for a chat that starts with: "${firstMessage}". Return only the title.`
      );
      return result.response.text().trim() || "New Chat";
    }
  } catch {
    // ignore
  }
  return "New Chat";
}
