import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { NoteEntity } from './note.entity';
import { NoteVersionEntity } from './noteversion.entity';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { v4 as uuidv4 } from 'uuid';
import { RowDataPacket, ResultSetHeader, FieldPacket } from 'mysql2';

@Injectable()
export class NotesRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(userId: string, dto: CreateNoteDto, imageUrl: string | null): Promise<NoteEntity> {
    const id = uuidv4();

    await this.db.execute(
      `INSERT INTO notes (
        id, userId, pageId, noteTitle, noteContent, imageUrl,
        createdBy, modifiedBy, createdOn, modifiedOn,
        recStatus, recSequence, dataStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), 'A', 1, '1')`,
      [id, userId, dto.pageId, dto.noteTitle, dto.noteContent, imageUrl, userId, userId]
    );

    return this.findOne(id);
  }

  async findByPagePaginated(
    pageId: string,
    limit: number,
    offset: number,
    search: string,
    sortBy: string,
  ): Promise<{ notes: NoteEntity[]; totalNotes: number }> {
    const sortColumn = ['createdOn', 'modifiedOn'].includes(sortBy) ? sortBy : 'createdOn';
    const searchClause = search ? `AND (noteTitle LIKE ? OR noteContent LIKE ?)` : '';
    const searchValues = search ? [`%${search}%`, `%${search}%`] : [];

    const [rows]: [NoteEntity[], FieldPacket[]] = await this.db.query(
      `SELECT * FROM notes WHERE pageId = ? AND recStatus = 'A' ${searchClause}
       ORDER BY ${sortColumn} DESC LIMIT ? OFFSET ?`,
      [pageId, ...searchValues, limit, offset]
    );

    const [countRows]: [RowDataPacket[], FieldPacket[]] = await this.db.query(
      `SELECT COUNT(*) as count FROM notes WHERE pageId = ? AND recStatus = 'A' ${searchClause}`,
      [pageId, ...searchValues]
    );

    return {
      notes: rows,
      totalNotes: countRows[0].count as number,
    };
  }

  async findOne(id: string): Promise<NoteEntity> {
    const [rows] = await this.db.query(
      `SELECT * FROM notes WHERE id = ? AND recStatus = 'A'`,
      [id],
    ) as [NoteEntity[], FieldPacket[]];

    return rows[0];
  }

  async update(id: string, dto: UpdateNoteDto): Promise<boolean> {
    const note = await this.findOne(id);
    if (!note) return false;

    const versionId = uuidv4();
    await this.db.execute(
      `INSERT INTO note_versions (
        id, noteId, userId, pageId, noteTitle, noteContent, imageUrl,
        createdBy, createdOn, modifiedBy, modifiedOn,
        recStatus, recSequence, dataStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?)`,
      [
        versionId, note.id, note.userId, note.pageId,
        note.noteTitle, note.noteContent, note.imageUrl,
        note.createdBy, note.createdOn, note.modifiedBy,
        note.recStatus, note.recSequence, note.dataStatus,
      ]
    );

    const [res]: [ResultSetHeader, any] = await this.db.execute(
      `UPDATE notes SET
         noteTitle = COALESCE(?, noteTitle),
         noteContent = COALESCE(?, noteContent),
         imageUrl = COALESCE(?, imageUrl),
         modifiedBy = modifiedBy,
         modifiedOn = NOW(),
         recSequence = recSequence + 1
       WHERE id = ? AND recStatus = 'A'`,
      [dto.noteTitle ?? null, dto.noteContent ?? null, dto.imageUrl ?? null, id]
    );

    return res.affectedRows > 0;
  }

  async softDelete(id: string): Promise<boolean> {
    const [res]: [ResultSetHeader, any] = await this.db.execute(
      `UPDATE notes SET recStatus = 'X', modifiedOn = NOW(), recSequence = recSequence + 1 WHERE id = ?`,
      [id]
    );
    return res.affectedRows > 0;
  }

  async getNoteVersions(noteId: string): Promise<NoteVersionEntity[]> {
    const [rows] = await this.db.query(
      `SELECT * FROM note_versions WHERE noteId = ? ORDER BY modifiedOn DESC`,
      [noteId]
    );
    return rows as NoteVersionEntity[];
  }
}
