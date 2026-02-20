import { Injectable, Inject } from '@nestjs/common';
import { IStorageAdapter, DocumentMetadata } from '../storage/storage.interface';

@Injectable()
export class DocumentsService {
  constructor(
    @Inject('STORAGE_ADAPTER')
    private readonly storageAdapter: IStorageAdapter,
  ) {}

  async uploadDocument(file: Express.Multer.File, category: string): Promise<DocumentMetadata> {
    return this.storageAdapter.saveDocument(file, category);
  }

  async getDocument(id: string): Promise<{ metadata: DocumentMetadata; buffer: Buffer }> {
    return this.storageAdapter.getDocument(id);
  }

  async listDocuments(): Promise<DocumentMetadata[]> {
    return this.storageAdapter.listDocuments();
  }

  async deleteDocument(id: string): Promise<void> {
    return this.storageAdapter.deleteDocument(id);
  }
}
