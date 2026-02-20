import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { DocumentsService } from './documents.service';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body('category') category: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (!category || category.trim() === '') {
      throw new BadRequestException('Category is required');
    }

    console.log('Received file:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      category,
    });

    const allowedMimeTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(`Only Excel files are allowed (.xls, .xlsx). Received: ${file.mimetype}`);
    }

    const metadata = await this.documentsService.uploadDocument(file, category);

    return {
      message: 'File uploaded successfully',
      document: metadata,
    };
  }

  @Get()
  async listDocuments() {
    const documents = await this.documentsService.listDocuments();
    return {
      count: documents.length,
      documents,
    };
  }

  @Get(':id')
  async downloadDocument(@Param('id') id: string, @Res() res: Response) {
    const { metadata, buffer } = await this.documentsService.getDocument(id);

    res.setHeader('Content-Type', metadata.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${metadata.storedName}"`);
    res.send(buffer);
  }

  @Delete(':id')
  async deleteDocument(@Param('id') id: string) {
    await this.documentsService.deleteDocument(id);
    return {
      message: 'Document deleted successfully',
    };
  }
}
