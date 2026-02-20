export interface DocumentMetadata {
  id: string;
  originalName: string;
  storedName: string;
  category: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface IStorageAdapter {
  saveDocument(file: Express.Multer.File, category: string): Promise<DocumentMetadata>;
  getDocument(id: string): Promise<{ metadata: DocumentMetadata; buffer: Buffer }>;
  deleteDocument(id: string): Promise<void>;
  listDocuments(): Promise<DocumentMetadata[]>;
}
