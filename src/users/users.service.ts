import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersRepository } from './users.repository';
import { UserEntity } from './user.entity';
import { v4 as uuidv4 } from 'uuid';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepo: UsersRepository) {}

  async register(dto: CreateUserDto): Promise<UserEntity> {
    const existing = await this.usersRepo.findByUserName(dto.userName);
    if (existing) throw new ConflictException('Username already exists');

    const id = uuidv4();
    const password = await bcrypt.hash(dto.password, 10);
    const user = await this.usersRepo.createUser(id, dto.userName, password);

    return user;
  }

  async findAll(options: {
    search?: string;
    sortBy?: string;
    order?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
  }): Promise<{ users: UserEntity[]; total: number }> {
    return this.usersRepo.findAll(options);
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.usersRepo.findById(id);
  }

  async update(id: string, dto: CreateUserDto): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');

    const password = await bcrypt.hash(dto.password, 10);
    await this.usersRepo.updateUser(id, dto.userName, password);

    const updatedUser = await this.findById(id); 
    if (updatedUser) {
      await this.usersRepo.createUserVersion({
        id: uuidv4(), 
        userId: updatedUser.id,
        oldUserName: updatedUser.userName,
        oldPassword: updatedUser.password,
        versionCreatedBy: updatedUser.createdBy,
        versionCreatedOn: updatedUser.createdOn,
        modifiedBy: updatedUser.modifiedBy,
        modifiedOn: updatedUser.modifiedOn,
        recStatus: updatedUser.recStatus,
        recSequence: updatedUser.recSequence,
        dataStatus: updatedUser.dataStatus
      });
    }
  }

  async softDelete(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');
    await this.usersRepo.softDelete(id);

    const deletedUser = await this.findById(id);
    if (deletedUser) {
      await this.usersRepo.createUserVersion({
        id: uuidv4(), // 👈 Fix: use 'id'
        userId: deletedUser.id,
        oldUserName: deletedUser.userName,
        oldPassword: deletedUser.password,
        versionCreatedBy: deletedUser.createdBy,
        versionCreatedOn: deletedUser.createdOn,
        modifiedBy: deletedUser.modifiedBy,
        modifiedOn: new Date(),
        recStatus: deletedUser.recStatus,
        recSequence: deletedUser.recSequence,
        dataStatus: deletedUser.dataStatus
      });
    }
  }
}
