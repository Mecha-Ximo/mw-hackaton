export interface DocumentMetadata {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface IStorageAdapter {
  saveDocument(file: Express.Multer.File): Promise<DocumentMetadata>;
  getDocument(id: string): Promise<{ metadata: DocumentMetadata; buffer: Buffer }>;
  deleteDocument(id: string): Promise<void>;
  listDocuments(): Promise<DocumentMetadata[]>;
}
