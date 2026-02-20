import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { FileSystemStorageAdapter } from '../storage/filesystem-storage.adapter';

@Module({
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    {
      provide: 'STORAGE_ADAPTER',
      useClass: FileSystemStorageAdapter,
    },
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
