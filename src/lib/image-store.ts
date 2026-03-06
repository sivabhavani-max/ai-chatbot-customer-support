interface StoredImage {
  base64: string;
  mimeType: string;
  documentId: string;
  fileName: string;
}

class ImageStore {
  private images: Map<string, StoredImage> = new Map();

  add(
    documentId: string,
    fileName: string,
    base64: string,
    mimeType: string
  ): void {
    this.images.set(documentId, { base64, mimeType, documentId, fileName });
  }

  get(documentId: string): StoredImage | undefined {
    return this.images.get(documentId);
  }

  getAll(): StoredImage[] {
    return Array.from(this.images.values());
  }

  remove(documentId: string): void {
    this.images.delete(documentId);
  }

  hasImages(): boolean {
    return this.images.size > 0;
  }
}

export const imageStore = new ImageStore();
