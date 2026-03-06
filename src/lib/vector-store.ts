import { embedText, withRetry } from "./ai-provider";
import { DocumentChunk, SimilarityResult } from "@/types";

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

class VectorStore {
  private chunks: DocumentChunk[] = [];

  async addChunks(
    documentId: string,
    documentName: string,
    textChunks: string[]
  ): Promise<number> {
    const allNewChunks: DocumentChunk[] = [];

    for (let i = 0; i < textChunks.length; i++) {
      const embedding = await withRetry(() => embedText(textChunks[i]));

      allNewChunks.push({
        id: `${documentId}-chunk-${i}`,
        documentId,
        documentName,
        content: textChunks[i],
        embedding,
        chunkIndex: i,
      });
    }

    this.chunks.push(...allNewChunks);
    return allNewChunks.length;
  }

  async search(query: string, topK: number = 3): Promise<SimilarityResult[]> {
    if (this.chunks.length === 0) return [];

    const queryEmbedding = await withRetry(() => embedText(query));
    if (queryEmbedding.length === 0) return [];

    const scored = this.chunks.map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK).filter((r) => r.score > 0.3);
  }

  removeDocument(documentId: string): void {
    this.chunks = this.chunks.filter((c) => c.documentId !== documentId);
  }

  hasDocuments(): boolean {
    return this.chunks.length > 0;
  }
}

export const vectorStore = new VectorStore();
