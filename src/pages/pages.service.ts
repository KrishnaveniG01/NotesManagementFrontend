import { Injectable, NotFoundException } from '@nestjs/common';
import { PagesRepository } from './pages.repository';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';

@Injectable()
export class PagesService {
  constructor(private readonly repo: PagesRepository) {}

  async getPaginated(userId: string, page: number, sortBy: string, search?: string) {
    const limit = 10;
    const offset = (page - 1) * limit;
    const pages = await this.repo.getPaginatedPages(userId, offset, limit, sortBy, search);
    const totalCount = await this.repo.countPages(userId, search);
    const totalPages = Math.ceil(totalCount / limit);
    return { pages, totalPages };
  }

  async createPage(userId: string, dto: CreatePageDto) {
    const nextPageNumber = await this.repo.getNextPageNumber(userId);
    return this.repo.createPage(userId, nextPageNumber, dto);
  }

  async updatePage(id: string, dto: UpdatePageDto) {
    const ok = await this.repo.update(id, dto);
    if (!ok) throw new NotFoundException('Page not found');
    return { message: 'Page updated' };
  }

  async deletePage(id: string) {
    const ok = await this.repo.softDelete(id);
    if (!ok) throw new NotFoundException('Page not found');
    return { message: 'Page deleted' };
  }
}
