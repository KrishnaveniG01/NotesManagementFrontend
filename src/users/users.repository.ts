import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UserEntity } from './user.entity';
import { RowDataPacket } from 'mysql2';
import { v4 as uuidv4 } from 'uuid';
import { UserVersionEntity } from './userverison.entity';

@Injectable()
export class UsersRepository {
  constructor(private readonly db: DatabaseService) {}

  async findById(id: string): Promise<UserEntity | null> {
    const [rows]: [RowDataPacket[], any] = await this.db.query(
      'SELECT * FROM users WHERE id = ? AND recStatus = "A"',
      [id],
    );
    return rows.length > 0 ? (rows[0] as UserEntity) : null;
  }

  async findByUserName(userName: string): Promise<UserEntity | null> {
    const [rows]: [RowDataPacket[], any] = await this.db.query(
      'SELECT * FROM users WHERE userName = ? AND recStatus = "A"',
      [userName],
    );
    return rows.length > 0 ? (rows[0] as UserEntity) : null;
  }

  async findAll(options: {
    search?: string;
    sortBy?: string;
    order?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
  }): Promise<{ users: UserEntity[]; total: number }> {
    const {
      search = '',
      sortBy = 'createdOn',
      order = 'DESC',
      page = 1,
      limit = 10,
    } = options;

    const offset = (page - 1) * limit;
    const sortCol = ['userName', 'createdOn', 'modifiedOn'].includes(sortBy) ? sortBy : 'createdOn';

    const [rows] = await this.db.query(
      `SELECT * FROM users 
       WHERE recStatus = 'A' 
       AND userName LIKE ?
       ORDER BY ${sortCol} ${order}
       LIMIT ? OFFSET ?`,
      [`%${search}%`, limit, offset],
    );

    const [countResult] = await this.db.query(
      `SELECT COUNT(*) as total FROM users 
       WHERE recStatus = 'A' AND userName LIKE ?`,
      [`%${search}%`],
    );

    return {
      users: rows as UserEntity[],
      total: (countResult as any)[0].total,
    };
  }

  async createUser(id: string, userName: string, password: string): Promise<UserEntity> {
    const now = new Date();
    const entity: UserEntity = {
      id,
      userName,
      password,
      createdBy: id,
      createdOn: now,
      modifiedBy: id,
      modifiedOn: now,
      recStatus: 'A',
      recSequence: 1,
      dataStatus: '1',
    };

    await this.db.execute(
      `INSERT INTO users (id, userName, password, createdBy, createdOn, modifiedBy, modifiedOn, recStatus, recSequence, dataStatus)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'A', 1, '1')`,
      [id, userName, password, id, now, id, now]
    );

    await this.createUserVersion({
      id: uuidv4(),
      userId: id,
      oldUserName: userName,
      oldPassword: password,
      versionCreatedBy: id,
      versionCreatedOn: now,
      modifiedBy: id,
      modifiedOn: now,
      recStatus: 'A',
      recSequence: 1,
      dataStatus: '1',
    });

    return entity;
  }

  async updateUser(id: string, userName: string, password: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new Error('User not found');

    const newSequence = user.recSequence + 1;
    const now = new Date();

    await this.db.execute(
      `UPDATE users SET userName = ?, password = ?, modifiedBy = ?, modifiedOn = NOW(), recSequence = ?, dataStatus = 'F'
       WHERE id = ? AND recStatus = 'A'`,
      [userName, password, id, newSequence, id]
    );

    await this.createUserVersion({
      id: uuidv4(),
      userId: user.id,
      oldUserName: user.userName,
      oldPassword: user.password,
      versionCreatedBy: user.createdBy,
      versionCreatedOn: user.createdOn,
      modifiedBy: id,
      modifiedOn: now,
      recStatus: 'A',
      recSequence: newSequence,
      dataStatus: 'F',
    });
  }

  async softDelete(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new Error('User not found');

    const newSequence = user.recSequence + 1;
    const now = new Date();

    await this.db.execute(
      `UPDATE users SET recStatus = 'X', modifiedOn = NOW(), recSequence = ? WHERE id = ?`,
      [newSequence, id]
    );

    await this.createUserVersion({
      id: uuidv4(),
      userId: user.id,
      oldUserName: user.userName,
      oldPassword: user.password,
      versionCreatedBy: user.createdBy,
      versionCreatedOn: user.createdOn,
      modifiedBy: user.modifiedBy,
      modifiedOn: now,
      recStatus: 'X',
      recSequence: newSequence,
      dataStatus: user.dataStatus,
    });
  }

  async createUserVersion(data: UserVersionEntity): Promise<void> {
    await this.db.execute(
      `INSERT INTO user_versions (
        id, userId, oldUserName, oldPassword,
        versionCreatedOn, versionCreatedBy,
        modifiedOn, modifiedBy, recStatus, recSequence, dataStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.userId,
        data.oldUserName,
        data.oldPassword,
        data.versionCreatedOn,
        data.versionCreatedBy,
        data.modifiedOn,
        data.modifiedBy,
        data.recStatus,
        data.recSequence,
        data.dataStatus,
      ]
    );
  }
}