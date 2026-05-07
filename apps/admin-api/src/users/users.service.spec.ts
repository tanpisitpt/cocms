import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { UsersService } from './users.service';
import { User, UserRole, UserStatus } from './entities/user.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';

jest.mock('bcryptjs');

const mockUser = {
  id: 'user-uuid-1',
  fullName: 'Alice Admin',
  email: 'alice@cocms.io',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
  passwordHash: 'hashed',
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as User;

const mockSuperAdmin = {
  ...mockUser,
  id: 'user-uuid-2',
  role: UserRole.SUPER_ADMIN,
  email: 'super@cocms.io',
} as unknown as User;

const mockUserRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  count: jest.fn(),
};

const mockRefreshTokenRepo = {
  delete: jest.fn(),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(RefreshToken), useValue: mockRefreshTokenRepo },
      ],
    }).compile();
    service = module.get<UsersService>(UsersService);
    jest.resetAllMocks();
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      mockUserRepo.find.mockResolvedValue([mockUser]);
      const result = await service.findAll({});
      expect(result).toHaveLength(1);
      expect(mockUserRepo.find).toHaveBeenCalled();
    });

    it('should filter by role when provided', async () => {
      mockUserRepo.find.mockResolvedValue([mockUser]);
      await service.findAll({ role: UserRole.ADMIN });
      expect(mockUserRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ role: UserRole.ADMIN }),
        }),
      );
    });

    it('should filter by status when provided', async () => {
      mockUserRepo.find.mockResolvedValue([mockUser]);
      await service.findAll({ status: UserStatus.ACTIVE });
      expect(mockUserRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: UserStatus.ACTIVE }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      mockUserRepo.findOne.mockResolvedValue(mockUser);
      const result = await service.findOne('user-uuid-1');
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a user with hashed password', async () => {
      mockUserRepo.create.mockReturnValue({ ...mockUser });
      mockUserRepo.save.mockResolvedValue(mockUser);
      const result = await service.create({
        full_name: 'Alice Admin',
        email: 'alice@cocms.io',
        password: 'plainpass',
        role: UserRole.ADMIN,
      });
      expect(bcrypt.hash).toHaveBeenCalledWith('plainpass', 10);
      expect(result).toHaveProperty('id');
    });
  });

  describe('update', () => {
    it('should update user fields', async () => {
      const updated = { ...mockUser, fullName: 'Alice Updated' };
      mockUserRepo.findOne.mockResolvedValue({ ...mockUser });
      mockUserRepo.save.mockResolvedValue(updated);
      const result = await service.update('user-uuid-1', { full_name: 'Alice Updated' });
      expect(result.fullName).toBe('Alice Updated');
    });

    it('should re-hash password when password is provided', async () => {
      mockUserRepo.findOne.mockResolvedValue({ ...mockUser });
      mockUserRepo.save.mockResolvedValue(mockUser);
      await service.update('user-uuid-1', { password: 'newpassword' });
      expect(bcrypt.hash).toHaveBeenCalledWith('newpassword', 10);
    });

    it('should throw NotFoundException when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      await expect(service.update('non-existent', { full_name: 'X' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('reactivate', () => {
    it('should set user status to active', async () => {
      const inactive = { ...mockUser, status: UserStatus.INACTIVE };
      mockUserRepo.findOne.mockResolvedValue(inactive);
      mockUserRepo.save.mockResolvedValue({ ...inactive, status: UserStatus.ACTIVE });
      await service.reactivate('user-uuid-1');
      expect(mockUserRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: UserStatus.ACTIVE }),
      );
    });

    it('should throw NotFoundException when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      await expect(service.reactivate('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('deactivate', () => {
    it('should deactivate a user and revoke their refresh tokens', async () => {
      mockUserRepo.findOne.mockResolvedValue({ ...mockUser });
      mockUserRepo.save.mockResolvedValue({ ...mockUser, status: UserStatus.INACTIVE });
      mockRefreshTokenRepo.delete.mockResolvedValue({ affected: 1 });
      await service.deactivate('user-uuid-1');
      expect(mockUserRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: UserStatus.INACTIVE }),
      );
      expect(mockRefreshTokenRepo.delete).toHaveBeenCalledWith({ userId: 'user-uuid-1' });
    });

    it('should throw ForbiddenException when deactivating the last active super_admin', async () => {
      mockUserRepo.findOne.mockResolvedValue({ ...mockSuperAdmin });
      mockUserRepo.count.mockResolvedValue(1);
      await expect(service.deactivate('user-uuid-2')).rejects.toThrow(ForbiddenException);
    });

    it('should allow deactivating a super_admin when another active one exists', async () => {
      mockUserRepo.findOne.mockResolvedValue({ ...mockSuperAdmin });
      mockUserRepo.count.mockResolvedValue(2);
      mockUserRepo.save.mockResolvedValue({ ...mockSuperAdmin, status: UserStatus.INACTIVE });
      mockRefreshTokenRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.deactivate('user-uuid-2')).resolves.not.toThrow();
    });

    it('should throw NotFoundException when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      await expect(service.deactivate('non-existent')).rejects.toThrow(NotFoundException);
    });
  });
});
