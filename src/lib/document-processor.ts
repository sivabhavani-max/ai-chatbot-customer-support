// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse");
import mammoth from "mammoth";
import Papa from "papaparse";
import { DocumentType } from "@/types";

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;

export async function parseDocument(
  buffer: Buffer,
  mimeType: string
): Promise<{ text: string; type: DocumentType }> {
  if (mimeType === "application/pdf") {
    return { text: await parsePDF(buffer), type: "pdf" };
  }
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return { text: await parseDOCX(buffer), type: "docx" };
  }
  if (mimeType === "text/csv") {
    return { text: parseCSV(buffer), type: "csv" };
  }
  if (mimeType === "text/plain") {
    return { text: buffer.toString("utf-8"), type: "txt" };
  }
  throw new Error(`Unsupported document type: ${mimeType}`);
}

async function parsePDF(buffer: Buffer): Promise<string> {
  const data = await pdfParse(buffer);
  return data.text;
}

async function parseDOCX(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

function parseCSV(buffer: Buffer): string {
  const text = buffer.toString("utf-8");
  const parsed = Papa.parse(text, { header: true });
  return parsed.data
    .map((row, i) => {
      const entries = Object.entries(row as Record<string, unknown>)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      return `Row ${i + 1}: ${entries}`;
    })
    .join("\n");
}

export function chunkText(text: string): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length);
    chunks.push(text.slice(start, end));
    start += CHUNK_SIZE - CHUNK_OVERLAP;
  }
  return chunks.filter((chunk) => chunk.trim().length > 50);
}
