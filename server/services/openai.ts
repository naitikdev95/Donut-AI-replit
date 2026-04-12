import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY || "";
const isOpenRouter = apiKey.startsWith("sk-or-");

const openai = new OpenAI({
  apiKey,
  ...(isOpenRouter && { baseURL: "https://openrouter.ai/api/v1" }),
});

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

const FAST_MODEL = isOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini";
const ULTRA_MODEL = isOpenRouter ? "openai/gpt-4o" : "gpt-4o";
const TITLE_MODEL = isOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini";

export async function generateFastResponse(messages: ChatMessage[]): Promise<string> {
  const response = await openai.chat.completions.create({
    model: FAST_MODEL,
    messages: [
      {
        role: "system",
        content: "You are Donut, a helpful AI assistant. Be concise and clear in your responses.",
      },
      ...messages,
    ],
    temperature: 0.7,
    max_tokens: 1000,
  });
  return response.choices[0].message.content || "I couldn't generate a response. Please try again.";
}

export async function generateUltraResponse(messages: ChatMessage[]): Promise<string> {
  const [logicResponse, explainResponse] = await Promise.all([
    openai.chat.completions.create({
      model: ULTRA_MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are a logical reasoning and mathematics expert. Analyze the question carefully, provide step-by-step reasoning, mathematical precision, and factual accuracy. Focus on correctness and depth.",
        },
        ...messages,
      ],
      temperature: 0.3,
      max_tokens: 1200,
    }),
    openai.chat.completions.create({
      model: ULTRA_MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are a comprehensive educational expert. Provide thorough explanations with context, examples, and real-world applications. Focus on clarity and educational value for studying.",
        },
        ...messages,
      ],
      temperature: 0.6,
      max_tokens: 1200,
    }),
  ]);

  const logicText = logicResponse.choices[0].message.content || "";
  const explainText = explainResponse.choices[0].message.content || "";

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user")?.content || "";

  const synthResponse = await openai.chat.completions.create({
    model: FAST_MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are Donut, a synthesis AI. You receive two expert responses to a question and combine them into a single, highly accurate, educational answer optimized for studying, science, and mathematics. Remove redundancy, keep the best insights from both, and present a unified, structured response.",
      },
      {
        role: "user",
        content: `Original question: "${lastUserMessage}"\n\nExpert Response 1 (Logic/Math focus):\n${logicText}\n\nExpert Response 2 (Education/Explanation focus):\n${explainText}\n\nSynthesize these into the best possible answer:`,
      },
    ],
    temperature: 0.4,
    max_tokens: 1500,
  });

  return (
    synthResponse.choices[0].message.content ||
    logicText ||
    "I couldn't generate a response. Please try again."
  );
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
    console.error("OpenAI API error:", error);
    throw new Error("Failed to generate AI response. Please check your API key and try again.");
  }
}

export async function generateChatTitle(firstMessage: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: TITLE_MODEL,
      messages: [
        {
          role: "system",
          content:
            "Generate a short, descriptive title (max 5 words) for a chat conversation based on the first user message. Return only the title, no quotes or extra formatting.",
        },
        { role: "user", content: firstMessage },
      ],
      temperature: 0.5,
      max_tokens: 15,
    });
    return response.choices[0].message.content?.trim() || "New Chat";
  } catch {
    return "New Chat";
  }
}
