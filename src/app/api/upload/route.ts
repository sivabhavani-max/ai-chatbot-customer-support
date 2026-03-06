import { NextRequest, NextResponse } from "next/server";
import { parseDocument, chunkText } from "@/lib/document-processor";
import { vectorStore } from "@/lib/vector-store";
import { imageStore } from "@/lib/image-store";
import { UploadResponse, UploadedDocument } from "@/types";
import { randomUUID } from "crypto";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(
  request: NextRequest
): Promise<NextResponse<UploadResponse>> {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported file type: ${file.type}. Supported: PDF, DOCX, CSV, TXT, PNG, JPG, WebP, GIF`,
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "File too large (max 10MB)" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const documentId = randomUUID();

    // Images: store as base64 for multimodal chat, no text extraction
    if (file.type.startsWith("image/")) {
      imageStore.add(documentId, file.name, buffer.toString("base64"), file.type);

      const doc: UploadedDocument = {
        id: documentId,
        name: file.name,
        type: "image",
        size: file.size,
        uploadedAt: new Date().toISOString(),
        chunkCount: 0,
      };
      return NextResponse.json({ success: true, document: doc });
    }

    // Text documents: parse → chunk → embed → store
    const { text, type } = await parseDocument(buffer, file.type);
    const chunks = chunkText(text);

    if (chunks.length === 0) {
      return NextResponse.json(
        { success: false, error: "Document appears to be empty or too short" },
        { status: 400 }
      );
    }

    const chunkCount = await vectorStore.addChunks(documentId, file.name, chunks);

    const doc: UploadedDocument = {
      id: documentId,
      name: file.name,
      type,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      chunkCount,
    };

    return NextResponse.json({ success: true, document: doc });
  } catch (error) {
    console.error("Upload error:", error);

    const errorMessage =
      error instanceof Error && error.message.includes("429")
        ? "Rate limit exceeded. Please wait a moment and try again."
        : error instanceof Error && error.message.includes("API key")
          ? "Invalid API key. Please check your .env.local configuration."
          : error instanceof Error && error.message.includes("No AI API key")
            ? error.message
            : "Failed to process document. Please try again.";

    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
