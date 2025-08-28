import { Controller, Get, Post, Put, Delete, Body, Param, Req, Query, UseGuards } from '@nestjs/common';
import { PagesService } from './pages.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';

@Controller('pages')
@UseGuards(JwtAuthGuard)
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Get()
  async getPages(
    @Req() req: any,
    @Query('page') page = '1',
    @Query('sortBy') sortBy: 'createdOn' | 'pageColor' = 'createdOn',
    @Query('search') search?: string,
  ) {
    const userId = req.user.userId;
    const currentPage = parseInt(page, 10);
    return this.pagesService.getPaginated(userId, currentPage, sortBy, search);
  }

  @Post()
  async create(@Req() req: any, @Body() dto: CreatePageDto) {
    return this.pagesService.createPage(req.user.userId, dto);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdatePageDto) {
    return this.pagesService.updatePage(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.pagesService.deletePage(id);
  }
}
