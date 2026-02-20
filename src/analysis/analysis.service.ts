import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DocumentsService } from '../documents/documents.service';
import { TeamsService } from '../teams/teams.service';
import * as XLSX from 'xlsx';
import { promises as fs } from 'fs';
import { join } from 'path';

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);
  private readonly reportsPath = join(process.cwd(), 'db', 'expiration-reports');

  constructor(
    private readonly documentsService: DocumentsService,
    private readonly teamsService: TeamsService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async analyzeLatestFile() {
    this.logger.log('Running scheduled analysis of latest health-check file...');

    try {
      const documents = await this.documentsService.listDocuments();

      if (documents.length === 0) {
        this.logger.warn('No documents found to analyze');
        return;
      }

      // Filter only health-check category documents
      const healthCheckDocs = documents.filter(doc => doc.category === 'health-check');

      if (healthCheckDocs.length === 0) {
        this.logger.warn('No health-check documents found to analyze');
        return;
      }

      // Get the latest health-check document by upload date
      const latestDoc = healthCheckDocs.reduce((latest, current) => {
        const latestDate = new Date(latest.uploadedAt);
        const currentDate = new Date(current.uploadedAt);
        return currentDate > latestDate ? current : latest;
      });

      this.logger.log(`Analyzing latest health-check file: ${latestDoc.storedName} (ID: ${latestDoc.id})`);

      // Get the file content
      const { buffer } = await this.documentsService.getDocument(latestDoc.id);

      // Parse Excel file
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = 'EPIs';

      if (!workbook.SheetNames.includes(sheetName)) {
        this.logger.warn(`Sheet "${sheetName}" not found in the Excel file. Available sheets: ${workbook.SheetNames.join(', ')}`);
        return;
      }

      const worksheet = workbook.Sheets[sheetName];

      // Convert to JSON for analysis
      const data = XLSX.utils.sheet_to_json(worksheet);

      // Check for expired records
      const expiredRecords = await this.checkExpiredRecords(data, latestDoc);

      this.logger.log(`Analysis completed. Found ${expiredRecords.length} expired records.`);
    } catch (error) {
      this.logger.error('Error during file analysis:', error.message);
    }
  }

  private async ensureReportsDirectoryExists() {
    try {
      await fs.access(this.reportsPath);
    } catch {
      await fs.mkdir(this.reportsPath, { recursive: true });
      this.logger.log(`Created reports directory: ${this.reportsPath}`);
    }
  }

  private async checkExpiredRecords(data: any[], documentMetadata: any): Promise<any[]> {
    const now = new Date();
    const expiredRecords: any[] = [];

    // Check if the column exists
    if (data.length === 0) {
      this.logger.warn('No data found in the Excel file');
      return expiredRecords;
    }

    const firstRow = data[0];
    const hasExpirationColumn = 'Fecha Caducidad' in firstRow;

    if (!hasExpirationColumn) {
      this.logger.warn('Column "Fecha Caducidad" not found in the Excel file');
      return expiredRecords;
    }

    // Filter expired records
    for (const row of data) {
      const fechaCaducidad = row['Fecha Caducidad'];

      if (!fechaCaducidad) {
        continue;
      }

      // Parse the date - Excel dates can be serial numbers or strings
      let expirationDate: Date;

      if (typeof fechaCaducidad === 'number') {
        // Excel serial date number
        const parsedDate = XLSX.SSF.parse_date_code(fechaCaducidad);
        expirationDate = new Date(
          parsedDate.y,
          parsedDate.m - 1,
          parsedDate.d
        );
      } else if (typeof fechaCaducidad === 'string') {
        expirationDate = new Date(fechaCaducidad);
      } else {
        continue;
      }

      // Check if expired
      if (expirationDate < now) {
        expiredRecords.push(row);
      }
    }

    // Save expired records if any found
    if (expiredRecords.length > 0) {
      await this.saveExpiredRecords(expiredRecords, documentMetadata);
      // Send Teams notification
      await this.teamsService.sendExpirationNotification(expiredRecords);
    } else {
      this.logger.log('No expired records found');
    }

    return expiredRecords;
  }

  private async saveExpiredRecords(expiredRecords: any[], documentMetadata: any) {
    await this.ensureReportsDirectoryExists();

    const timestamp = new Date().toISOString().replace(/:/g, '-').replace(/\..+/, '');
    const reportFileName = `expiration-report_${timestamp}.json`;
    const reportPath = join(this.reportsPath, reportFileName);

    const report = {
      generatedAt: new Date().toISOString(),
      sourceDocument: {
        id: documentMetadata.id,
        name: documentMetadata.storedName,
        originalName: documentMetadata.originalName,
        uploadedAt: documentMetadata.uploadedAt,
      },
      expiredRecordsCount: expiredRecords.length,
      expiredRecords,
    };

    await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');

    this.logger.log(`Expiration report saved: ${reportFileName}`);
    this.logger.log(`Total expired records: ${expiredRecords.length}`);
  }
}
