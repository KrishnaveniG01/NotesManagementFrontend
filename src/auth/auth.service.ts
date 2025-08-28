import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersRepository } from '../users/users.repository';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.usersRepository.findByUserName(dto.userName);
    if (existingUser) {
      throw new ConflictException('Username already taken');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const userId = uuidv4();

    const user = await this.usersRepository.createUser(userId, dto.userName, hashedPassword);

    const token = this.jwtService.sign({
      id: user.id,
      userName: user.userName,
    });

    return {
      access_token: token,
      user: {
        id: user.id,
        userName: user.userName,
        createdBy: user.createdBy,
        createdOn: user.createdOn,
        modifiedBy: user.modifiedBy,
        modifiedOn: user.modifiedOn,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersRepository.findByUserName(dto.userName);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.jwtService.sign({
      id: user.id,
      userName: user.userName,
    });

    return { access_token: token };
  }
}
