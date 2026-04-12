import { GoogleGenerativeAI } from "@google/generative-ai";

const geminiKey = process.env.GEMINI_API_KEY || "";
let genAI: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
  if (!genAI && geminiKey) {
    genAI = new GoogleGenerativeAI(geminiKey);
  }
  if (!genAI) throw new Error("GEMINI_API_KEY not configured");
  return genAI;
}

export function isGeminiAvailable(): boolean {
  return !!geminiKey;
}

export interface GeminiMessage {
  role: "user" | "assistant";
  content: string;
}

export async function generateGeminiResponse(
  messages: GeminiMessage[],
  systemPrompt: string
): Promise<string> {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({
    model: "gemini-1.5-pro",
    systemInstruction: systemPrompt,
  });

  const history = messages.slice(0, -1).map((msg) => ({
    role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: msg.content }],
  }));

  const lastMessage = messages[messages.length - 1];
  const chat = model.startChat({ history });
  const result = await chat.sendMessage(lastMessage?.content || "");
  return result.response.text();
}

export async function generateGeminiFast(messages: GeminiMessage[]): Promise<string> {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({
    model: "gemini-1.5-flash",
    systemInstruction:
      "You are Donut, a helpful AI assistant. Be concise and clear. Format mathematical equations using LaTeX notation: inline with $...$ and block with $$...$$.",
  });

  const history = messages.slice(0, -1).map((msg) => ({
    role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: msg.content }],
  }));

  const lastMessage = messages[messages.length - 1];
  const chat = model.startChat({ history });
  const result = await chat.sendMessage(lastMessage?.content || "");
  return result.response.text();
}

export async function analyzeImageWithGemini(
  imageBase64: string,
  mimeType: string,
  userPrompt: string,
  messages: GeminiMessage[]
): Promise<string> {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({
    model: "gemini-1.5-flash",
    systemInstruction:
      "You are Donut, an AI assistant with vision capabilities. Analyze images thoroughly. Format any mathematical equations using LaTeX: inline $...$ or block $$...$$.",
  });

  const imagePart = {
    inlineData: { data: imageBase64, mimeType },
  };

  const contextText =
    messages.length > 1
      ? `Previous context:\n${messages
          .slice(0, -1)
          .map((m) => `${m.role}: ${m.content}`)
          .join("\n")}\n\n`
      : "";

  const result = await model.generateContent([
    contextText + (userPrompt || "Analyze and describe this image in detail."),
    imagePart,
  ]);
  return result.response.text();
}
