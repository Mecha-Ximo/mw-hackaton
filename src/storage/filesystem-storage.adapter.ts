import { Injectable } from '@nestjs/common';
import { IStorageAdapter, DocumentMetadata } from './storage.interface';
import { promises as fs } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';

@Injectable()
export class FileSystemStorageAdapter implements IStorageAdapter {
  private readonly storagePath = join(process.cwd(), 'db', 'docs');
  private readonly metadataPath = join(process.cwd(), 'db', 'metadata.json');

  async ensureStorageExists(): Promise<void> {
    try {
      await fs.access(this.storagePath);
    } catch {
      await fs.mkdir(this.storagePath, { recursive: true });
    }
  }

  async saveDocument(file: Express.Multer.File, category: string): Promise<DocumentMetadata> {
    await this.ensureStorageExists();

    const id = randomUUID();
    const uploadDate = new Date();
    const timestamp = uploadDate.toISOString()
      .replace(/:/g, '-')
      .replace(/\..+/, '');
    const fileExtension = file.originalname.split('.').pop();
    const storedName = `${category}_${timestamp}.${fileExtension}`;
    const filePath = join(this.storagePath, storedName);

    await fs.writeFile(filePath, file.buffer);

    const metadata: DocumentMetadata = {
      id,
      originalName: file.originalname,
      storedName,
      category,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: uploadDate,
    };

    await this.saveMetadata(metadata);

    return metadata;
  }

  async getDocument(id: string): Promise<{ metadata: DocumentMetadata; buffer: Buffer }> {
    const allMetadata = await this.loadAllMetadata();
    const metadata = allMetadata.find((m) => m.id === id);

    if (!metadata) {
      throw new Error(`Document with id ${id} not found`);
    }

    const filePath = join(this.storagePath, metadata.storedName);
    const buffer = await fs.readFile(filePath);

    return { metadata, buffer };
  }

  async deleteDocument(id: string): Promise<void> {
    const allMetadata = await this.loadAllMetadata();
    const metadata = allMetadata.find((m) => m.id === id);

    if (!metadata) {
      throw new Error(`Document with id ${id} not found`);
    }

    const filePath = join(this.storagePath, metadata.storedName);
    await fs.unlink(filePath);

    const updatedMetadata = allMetadata.filter((m) => m.id !== id);
    await fs.writeFile(this.metadataPath, JSON.stringify(updatedMetadata, null, 2));
  }

  async listDocuments(): Promise<DocumentMetadata[]> {
    return this.loadAllMetadata();
  }

  private async saveMetadata(metadata: DocumentMetadata): Promise<void> {
    const allMetadata = await this.loadAllMetadata();
    allMetadata.push(metadata);
    await fs.writeFile(this.metadataPath, JSON.stringify(allMetadata, null, 2));
  }

  private async loadAllMetadata(): Promise<DocumentMetadata[]> {
    try {
      const data = await fs.readFile(this.metadataPath, 'utf-8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
}
