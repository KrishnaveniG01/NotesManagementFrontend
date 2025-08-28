import { Module } from '@nestjs/common';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';
import { NotesRepository } from './notes.repository';
import { PagesModule } from '../pages/pages.module';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [PagesModule, DatabaseModule],
  controllers: [NotesController],
  providers: [NotesService, NotesRepository],
})
export class NotesModule {}
