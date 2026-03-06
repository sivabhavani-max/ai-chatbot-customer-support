import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { GroundingSource } from "@/types";

// --- Provider detection ---
export type Provider = "gemini" | "openai";

export function getProvider(): Provider {
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  throw new Error(
    "No AI API key configured. Set OPENAI_API_KEY or GEMINI_API_KEY in .env.local"
  );
}

// --- Lazy singletons ---
let _gemini: GoogleGenAI | null = null;
let _openai: OpenAI | null = null;

function getGemini(): GoogleGenAI {
  if (!_gemini) {
    _gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }
  return _gemini;
}

function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
  }
  return _openai;
}

// --- Shared constants ---
export const SYSTEM_INSTRUCTION = `You are a helpful, professional AI customer support assistant.
You answer questions accurately and concisely. When provided with context from uploaded documents,
use that context to answer and cite which document the information comes from.
If you don't know the answer, say so honestly.
Always be polite, clear, and solution-oriented.
Format your responses using markdown when appropriate for readability.`;

// --- Chat streaming ---
export interface ChatChunk {
  text?: string;
  sources?: GroundingSource[];
}

export interface StreamChatOptions {
  messages: Array<{ role: "user" | "model"; content: string }>;
  enableWebSearch: boolean;
  ragContext: string;
  images: Array<{ base64: string; mimeType: string }>;
}

export async function* streamChat(
  options: StreamChatOptions
): AsyncGenerator<ChatChunk> {
  const provider = getProvider();
  if (provider === "openai") {
    yield* streamOpenAI(options);
  } else {
    yield* streamGemini(options);
  }
}

// --- Gemini streaming ---
const GEMINI_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite"] as const;

async function* streamGemini(
  options: StreamChatOptions
): AsyncGenerator<ChatChunk> {
  const { messages, enableWebSearch, ragContext, images } = options;
  const ai = getGemini();

  // Build multi-turn contents with Gemini format
  const contents = messages.map((msg, idx) => {
    const parts: Array<
      | { text: string }
      | { inlineData: { data: string; mimeType: string } }
    > = [{ text: msg.content }];

    if (idx === messages.length - 1 && msg.role === "user") {
      if (ragContext) {
        parts[0] = { text: ragContext + "\n\nUser question: " + msg.content };
      }
      for (const img of images) {
        parts.push({
          inlineData: { data: img.base64, mimeType: img.mimeType },
        });
      }
    }

    return { role: msg.role as "user" | "model", parts };
  });

  const tools = enableWebSearch ? [{ googleSearch: {} }] : undefined;

  // Try models with fallback on 429
  let responseStream = null;
  let lastError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    try {
      responseStream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction:
            SYSTEM_INSTRUCTION + (ragContext ? "\n" + ragContext : ""),
          tools,
        },
      });
      break;
    } catch (error) {
      lastError = error as Error;
      const is429 =
        lastError.message.includes("429") ||
        lastError.message.includes("RESOURCE_EXHAUSTED");
      if (is429) {
        console.warn(`Gemini model ${model} rate limited, trying next...`);
        continue;
      }
      throw error;
    }
  }

  if (!responseStream) {
    throw lastError || new Error("All Gemini models failed");
  }

  for await (const chunk of responseStream) {
    const text = chunk.text || "";
    if (text) {
      yield { text };
    }

    const metadata = chunk.candidates?.[0]?.groundingMetadata;
    if (metadata?.groundingChunks) {
      const sources = metadata.groundingChunks
        .filter((gc) => gc.web)
        .map((gc) => ({
          uri: gc.web?.uri || "",
          title: gc.web?.title || "",
        }));
      if (sources.length > 0) {
        yield { sources };
      }
    }
  }
}

// --- OpenAI streaming ---
async function* streamOpenAI(
  options: StreamChatOptions
): AsyncGenerator<ChatChunk> {
  const { messages, ragContext, images } = options;
  const client = getOpenAI();

  // Build OpenAI messages format
  const openaiMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_INSTRUCTION + (ragContext ? "\n" + ragContext : "") },
  ];

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const role = msg.role === "model" ? "assistant" : "user";

    // For the last user message, inject RAG context and images
    if (i === messages.length - 1 && msg.role === "user") {
      const content: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [];

      const textContent = ragContext
        ? ragContext + "\n\nUser question: " + msg.content
        : msg.content;
      content.push({ type: "text", text: textContent });

      for (const img of images) {
        content.push({
          type: "image_url",
          image_url: {
            url: `data:${img.mimeType};base64,${img.base64}`,
          },
        });
      }

      openaiMessages.push({ role: "user", content });
    } else {
      openaiMessages.push({ role, content: msg.content });
    }
  }

  const stream = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: openaiMessages,
    stream: true,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) {
      yield { text };
    }
  }
}

// --- Embeddings ---
export async function embedText(text: string): Promise<number[]> {
  const provider = getProvider();
  if (provider === "openai") {
    return embedOpenAI(text);
  }
  return embedGemini(text);
}

async function embedGemini(text: string): Promise<number[]> {
  const response = await getGemini().models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
  });
  return response.embeddings?.[0]?.values ?? [];
}

async function embedOpenAI(text: string): Promise<number[]> {
  const response = await getOpenAI().embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return response.data[0]?.embedding ?? [];
}

// --- Retry helper ---
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  baseDelay: number = 2000
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const isRetryable =
        error instanceof Error &&
        (error.message.includes("429") ||
          error.message.includes("RESOURCE_EXHAUSTED") ||
          error.message.includes("Rate limit"));

      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }

      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw new Error("Max retries exceeded");
}
