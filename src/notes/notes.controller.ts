import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  Req,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { Express } from 'express';
import { NotesService } from './notes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@Controller('notes')
@UseGuards(JwtAuthGuard)
export class NotesController {
  constructor(private readonly svc: NotesService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const filename = `${Date.now()}-${file.originalname}`;
          cb(null, filename);
        },
      }),
    }),
  )
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateNoteDto,
    @UploadedFile() image: Express.Multer.File,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId: string = String(req.user.userId);
    const imageUrl = image ? `/uploads/${image.filename}` : null;
    return this.svc.create(userId, dto, imageUrl);
  }

  @Get(':pageId')
  async findByPage(
    @Param('pageId') pageId: string,
    @Query('page') page = '1',
    @Query('search') search = '',
    @Query('sortBy') sortBy: 'createdOn' | 'modifiedOn' = 'createdOn',
  ) {
    const pg = parseInt(page, 10);
    return this.svc.findByPage(pageId, pg, search, sortBy);
  }

  @Get('note/:id')
  async findById(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Put('note/:id')
  async update(@Param('id') id: string, @Body() dto: UpdateNoteDto) {
    return this.svc.update(id, dto);
  }

  @Delete('note/:id')
  async delete(@Param('id') id: string) {
    return this.svc.softDelete(id);
  }

  @Get('note/:id/versions')
  async getVersions(@Param('id') id: string) {
    return this.svc.getNoteVersions(id);
  }
}
