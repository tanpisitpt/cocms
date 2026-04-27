import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole, UserStatus } from './entities/user.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface ListUsersQuery {
  role?: UserRole;
  status?: UserStatus;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
  ) {}

  findAll(query: ListUsersQuery): Promise<User[]> {
    const where: Partial<User> = {};
    if (query.role) where.role = query.role;
    if (query.status) where.status = query.status;
    return this.userRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async create(dto: CreateUserDto): Promise<User> {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      fullName: dto.full_name,
      email: dto.email,
      passwordHash,
      role: dto.role,
      status: UserStatus.ACTIVE,
    });
    return this.userRepo.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    if (dto.full_name !== undefined) user.fullName = dto.full_name;
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    return this.userRepo.save(user);
  }

  async reactivate(id: string): Promise<void> {
    const user = await this.findOne(id);
    user.status = UserStatus.ACTIVE;
    await this.userRepo.save(user);
  }

  async deactivate(id: string): Promise<void> {
    const user = await this.findOne(id);
    if (user.role === UserRole.SUPER_ADMIN) {
      const activeSuperAdmins = await this.userRepo.count({
        where: { role: UserRole.SUPER_ADMIN, status: UserStatus.ACTIVE },
      });
      if (activeSuperAdmins <= 1) {
        throw new ForbiddenException('Cannot deactivate the last active Super Admin');
      }
    }
    user.status = UserStatus.INACTIVE;
    await this.userRepo.save(user);
    await this.refreshTokenRepo.delete({ userId: id });
  }
}
