import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';

const mockUser: User = {
  id: 'user-uuid-1',
  fullName: 'Super Admin',
  email: 'admin@cocms.io',
  passwordHash: '$2b$10$hashedpassword',
  role: UserRole.SUPER_ADMIN,
  status: UserStatus.ACTIVE,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockUserRepo = {
  findOne: jest.fn(),
};

const mockRefreshTokenRepo = {
  save: jest.fn(),
  findOne: jest.fn(),
  delete: jest.fn(),
};

const mockJwtService = {
  signAsync: jest.fn().mockResolvedValue('mock.jwt.token'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: mockRefreshTokenRepo,
        },
        { provide: JwtService, useValue: mockJwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, def?: unknown) => {
              const map: Record<string, unknown> = {
                REFRESH_TOKEN_EXPIRES_IN: '7d',
              };
              return map[key] ?? def;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('validateUser', () => {
    it('should return user when credentials are valid', async () => {
      mockUserRepo.findOne.mockResolvedValue(mockUser);
      const result = await service.validateUser('admin@cocms.io', 'correct-password');
      expect(result).toBeDefined();
    });

    it('should return null when password is incorrect', async () => {
      mockUserRepo.findOne.mockResolvedValue(mockUser);
      const result = await service.validateUser('admin@cocms.io', 'wrong-password');
      expect(result).toBeNull();
    });

    it('should return null when user is inactive', async () => {
      const inactiveUser = { ...mockUser, status: UserStatus.INACTIVE };
      mockUserRepo.findOne.mockResolvedValue(inactiveUser);
      const result = await service.validateUser('admin@cocms.io', 'password');
      expect(result).toBeNull();
    });

    it('should return null when user does not exist', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      const result = await service.validateUser('nobody@cocms.io', 'password');
      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('should return access_token and expires_in', async () => {
      mockRefreshTokenRepo.save.mockResolvedValue({});
      const result = await service.login(mockUser);
      expect(result).toHaveProperty('access_token');
      expect(result).toHaveProperty('expires_in', 900);
    });
  });

  describe('refresh', () => {
    it('should return new access_token when refresh token is valid', async () => {
      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      mockRefreshTokenRepo.findOne.mockResolvedValue({
        id: 'rt-uuid',
        userId: mockUser.id,
        user: mockUser,
        tokenHash: 'hashed-token',
        expiresAt: futureDate,
      });
      mockRefreshTokenRepo.save.mockResolvedValue({});
      const result = await service.refresh('valid-refresh-token');
      expect(result).toHaveProperty('access_token');
    });

    it('should throw UnauthorizedException when token is expired', async () => {
      const pastDate = new Date(Date.now() - 1000);
      mockRefreshTokenRepo.findOne.mockResolvedValue({
        id: 'rt-uuid',
        userId: mockUser.id,
        user: mockUser,
        tokenHash: 'hashed-token',
        expiresAt: pastDate,
      });
      await expect(service.refresh('expired-token')).rejects.toThrow();
    });

    it('should throw UnauthorizedException when token not found', async () => {
      mockRefreshTokenRepo.findOne.mockResolvedValue(null);
      await expect(service.refresh('invalid-token')).rejects.toThrow();
    });
  });

  describe('logout', () => {
    it('should delete the refresh token', async () => {
      mockRefreshTokenRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.logout('valid-refresh-token')).resolves.not.toThrow();
      expect(mockRefreshTokenRepo.delete).toHaveBeenCalled();
    });
  });
});
