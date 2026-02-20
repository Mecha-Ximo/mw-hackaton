import { Module } from '@nestjs/common';
import { AnalysisService } from './analysis.service';
import { DocumentsModule } from '../documents/documents.module';
import { TeamsModule } from '../teams/teams.module';

@Module({
  imports: [DocumentsModule, TeamsModule],
  providers: [AnalysisService],
  exports: [AnalysisService],
})
export class AnalysisModule {}
