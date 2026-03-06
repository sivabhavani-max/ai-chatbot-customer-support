export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
  sources?: GroundingSource[];
  isStreaming?: boolean;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface UploadedDocument {
  id: string;
  name: string;
  type: DocumentType;
  size: number;
  uploadedAt: string;
  chunkCount: number;
}

export type DocumentType = "pdf" | "docx" | "csv" | "txt" | "image";

export interface DocumentChunk {
  id: string;
  documentId: string;
  documentName: string;
  content: string;
  embedding: number[];
  chunkIndex: number;
}

export interface ChatRequest {
  messages: Array<{ role: "user" | "model"; content: string }>;
  enableWebSearch: boolean;
}

export interface UploadResponse {
  success: boolean;
  document?: UploadedDocument;
  error?: string;
}

export interface SimilarityResult {
  chunk: DocumentChunk;
  score: number;
}
