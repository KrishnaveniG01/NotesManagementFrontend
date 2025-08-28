import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { NotesRepository } from './notes.repository';
import { PagesRepository } from '../pages/pages.repository';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';

@Injectable()
export class NotesService {
  constructor(
    private readonly repo: NotesRepository,
    private readonly pagesRepo: PagesRepository,
  ) {}

  async create(userId: string, dto: CreateNoteDto, imageUrl: string | null) {
    // Ensure a page is created or reused as per logic
    return this.repo.create(userId, dto, imageUrl);
  }

  async findByPage(pageId: string, page: number, search: string, sortBy: string) {
    const limit = 10;
    const offset = (page - 1) * limit;
    return this.repo.findByPagePaginated(pageId, limit, offset, search, sortBy);
  }

  async findOne(id: string) {
    const note = await this.repo.findOne(id);
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  async update(id: string, dto: UpdateNoteDto) {
    const updated = await this.repo.update(id, dto);
    if (!updated) throw new BadRequestException('Note update failed or note not found.');
    return { message: 'Note updated successfully.' };
  }

  async softDelete(id: string) {
    const deleted = await this.repo.softDelete(id);
    if (!deleted) throw new NotFoundException('Note not found or already deleted');
    return { message: 'Note deleted successfully.' };
  }

  async getNoteVersions(noteId: string) {
    return this.repo.getNoteVersions(noteId);
  }
}
