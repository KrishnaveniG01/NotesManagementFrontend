import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { PageEntity } from './page.entity';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { v4 as uuidv4 } from 'uuid';
import { CreatePageDto } from './dto/create-page.dto';
import { PageVersionEntity } from './pageversion.entity';

@Injectable()
export class PagesRepository {
  constructor(private readonly db: DatabaseService) { }

  async createPage(userId: string, pageNumber: number, dto: CreatePageDto): Promise<PageEntity> {
    const id = uuidv4();
    const now = new Date();
    await this.db.execute(
      `INSERT INTO pages (id, userId, pageNumber, pageTitle, pageColor, createdOn, createdBy, modifiedOn, modifiedBy, recStatus, recSequence, dataStatus)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'A', 1, '1')`,
      [id, userId, pageNumber, dto.pageTitle, dto.pageColor, now, userId, now, userId]
    );

    await this.saveVersion({
      versionId: uuidv4(),
      pageId: id,
      userId,
      pageNumber,
      pageTitle: dto.pageTitle,
      pageColor: dto.pageColor,
      createdOn: now,
      createdBy: userId,
      modifiedOn: now,
      modifiedBy: userId,
      recStatus: 'A',
      recSequence: 1,
      dataStatus: '1'
    });

    return {
      id,
      userId,
      pageNumber,
      pageTitle: dto.pageTitle,
      pageColor: dto.pageColor,
      createdOn: now,
      createdBy: userId,
      modifiedOn: now,
      modifiedBy: userId,
      recStatus: 'A',
      recSequence: 1,
      dataStatus: 'FINAL'
    };
  }

  async saveVersion(version: PageVersionEntity): Promise<void> {
  await this.db.execute(
    `INSERT INTO page_versions (
      versionId, pageId, userId, pageNumber, pageTitle,
      pageColor, createdOn, createdBy, modifiedOn, modifiedBy,
      recStatus, recSequence, dataStatus
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      version.versionId,
      version.pageId,
      version.userId,
      version.pageNumber,
      version.pageTitle,
      version.pageColor,
      version.createdOn,
      version.createdBy,
      version.modifiedOn,
      version.modifiedBy,
      version.recStatus,
      version.recSequence,
      version.dataStatus,
    ]
  );
}


  async getPaginatedPages(userId: string, offset: number, limit: number, sortBy: string, search?: string): Promise<PageEntity[]> {
    const [rows] = await this.db.query(
      `SELECT p.*, COUNT(n.id) AS noteCount FROM pages p
       LEFT JOIN notes n ON p.id = n.pageId AND n.recStatus = 'A'
       WHERE p.userId = ? AND p.recStatus = 'A'
       ${search ? `AND p.pageTitle LIKE '%${search}%'` : ''}
       GROUP BY p.id
       ORDER BY ${sortBy} ASC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return (rows as RowDataPacket[]).map(row => row as PageEntity);
  }

  async countPages(userId: string, search?: string): Promise<number> {
    const [rows] = await this.db.query(
      `SELECT COUNT(*) AS count FROM pages
       WHERE userId = ? AND recStatus = 'A'
       ${search ? `AND pageTitle LIKE '%${search}%'` : ''}`,
      [userId]
    );
    return rows[0].count;
  }

  async getNextPageNumber(userId: string): Promise<number> {
    const [rows] = await this.db.query(
      `SELECT MAX(pageNumber) AS maxPage FROM pages WHERE userId = ? AND recStatus = 'A'`,
      [userId]
    );
    return (rows[0].maxPage || 0) + 1;
  }

  async update(id: string, updates: Partial<Pick<PageEntity, 'pageTitle' | 'pageColor'>>): Promise<boolean> {
    const [current] = await this.db.query(`SELECT * FROM pages WHERE id = ?`, [id]);
    const old = current[0] as PageEntity;
    if (!old) return false;

    const [res]: [ResultSetHeader, any] = await this.db.execute(
      `UPDATE pages SET
         pageTitle = COALESCE(?, pageTitle),
         pageColor = COALESCE(?, pageColor),
         modifiedOn = NOW(),
         modifiedBy = userId,
         recSequence = recSequence + 1
       WHERE id = ? AND recStatus = 'A'`,
      [updates.pageTitle ?? null, updates.pageColor ?? null, id]
    );

    if (res.affectedRows > 0) {
      const [rows] = await this.db.query('SELECT * FROM pages WHERE id = ?', [id]);
      const updatedPage = rows[0] as PageEntity;

      await this.saveVersion({
        versionId: uuidv4(),
        pageId: updatedPage.id,
        userId: updatedPage.userId,
        pageNumber: updatedPage.pageNumber,
        pageTitle: updatedPage.pageTitle,
        pageColor: updatedPage.pageColor,
        createdOn: updatedPage.createdOn,
        createdBy: updatedPage.createdBy,
        modifiedOn: updatedPage.modifiedOn,
         modifiedBy: updatedPage.modifiedBy,
         recStatus: updatedPage.recStatus,
        recSequence: updatedPage.recSequence,
        dataStatus: updatedPage.dataStatus,
      });
    }

    return res.affectedRows > 0;
  }

  async softDelete(id: string): Promise<boolean> {
    const [res]: [ResultSetHeader, any] = await this.db.execute(
      `UPDATE pages SET recStatus = 'D', modifiedOn = NOW(), recSequence = recSequence + 1 WHERE id = ?`,
      [id]
    );
    return res.affectedRows > 0;
  }
}