import { NextRequest } from "next/server";
import { streamChat, getProvider } from "@/lib/ai-provider";
import { vectorStore } from "@/lib/vector-store";
import { imageStore } from "@/lib/image-store";
import { ChatRequest } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { messages, enableWebSearch } = body;

    if (!messages || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "No messages provided" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const lastUserMessage = messages[messages.length - 1]?.content || "";

    // --- RAG: Retrieve relevant document chunks ---
    let ragContext = "";
    if (vectorStore.hasDocuments()) {
      const results = await vectorStore.search(lastUserMessage, 3);
      if (results.length > 0) {
        ragContext =
          "\n\n--- Relevant Document Context ---\n" +
          results
            .map((r) => `[From: ${r.chunk.documentName}]\n${r.chunk.content}`)
            .join("\n\n") +
          "\n--- End of Document Context ---\n\n" +
          "Use the above document context to answer the user's question when relevant. " +
          "Cite which document the information comes from.";
      }
    }

    // --- Collect uploaded images ---
    const images = imageStore.hasImages()
      ? imageStore.getAll().map((img) => ({
          base64: img.base64,
          mimeType: img.mimeType,
        }))
      : [];

    // --- Stream via unified provider ---
    const chatStream = streamChat({
      messages,
      enableWebSearch,
      ragContext,
      images,
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of chatStream) {
            if (chunk.text) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ text: chunk.text })}\n\n`)
              );
            }
            if (chunk.sources && chunk.sources.length > 0) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ sources: chunk.sources })}\n\n`
                )
              );
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          const msg =
            error instanceof Error && error.message.includes("429")
              ? "Rate limit exceeded. Please wait a minute and try again."
              : "Stream error occurred";
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`)
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat error:", error);

    const provider = (() => {
      try {
        return getProvider();
      } catch {
        return "unknown";
      }
    })();

    const is429 =
      error instanceof Error &&
      (error.message.includes("429") || error.message.includes("RESOURCE_EXHAUSTED"));

    const errorMessage = is429
      ? `Rate limit exceeded for ${provider}. Please wait a few minutes and try again.`
      : error instanceof Error && error.message.includes("API key")
        ? "Invalid API key. Please check your .env.local configuration."
        : error instanceof Error && error.message.includes("No AI API key")
          ? error.message
          : "Failed to process chat request. Please try again.";

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: is429 ? 429 : 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
