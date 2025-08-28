import { Module } from '@nestjs/common';
import { PagesController } from './pages.controller';
import { PagesService } from './pages.service';
import { DatabaseModule } from '../database/database.module';
import { PagesRepository } from './pages.repository';

@Module({
  imports: [DatabaseModule],
  controllers: [PagesController],
  providers: [PagesService, PagesRepository],
  exports: [PagesService, PagesRepository],
})
export class PagesModule {}
