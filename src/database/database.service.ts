import { Injectable } from '@nestjs/common';
import { createPool, Pool, ResultSetHeader, RowDataPacket, FieldPacket } from 'mysql2/promise';

@Injectable()
export class DatabaseService {
  private pool: Pool;

  constructor() {
    this.pool = createPool({
      host: 'localhost',
      user: 'root',
      password: 'Krish@720485',
      database: 'notes_app',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
    console.log('✅ MySQL connection pool created');
  }

  async query<T = any>(
    sql: string,
    params?: any[],
  ): Promise<[T[], FieldPacket[]]> {
    return this.pool.query(sql, params) as Promise<[T[], FieldPacket[]]>;
  }

  async execute(
    sql: string,
    params?: any[],
  ): Promise<[ResultSetHeader, FieldPacket[]]> {
    const [result, fields] = await this.pool.execute(sql, params);
    return [result as ResultSetHeader, fields];
  }
}
