import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';

const mockUser: Partial<User> = {
  id: 'user-uuid-1',
  fullName: 'Super Admin',
  email: 'admin@cocms.io',
  role: UserRole.SUPER_ADMIN,
  status: UserStatus.ACTIVE,
};

const mockAuthService = {
  validateUser: jest.fn(),
  login: jest
    .fn()
    .mockResolvedValue({ access_token: 'mock.jwt.token', expires_in: 900 }),
  refresh: jest
    .fn()
    .mockResolvedValue({ access_token: 'new.mock.jwt', expires_in: 900 }),
  logout: jest.fn().mockResolvedValue(undefined),
};

describe('AuthController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    })
      .overrideGuard(LocalAuthGuard)
      .useValue({
        canActivate: (ctx: import('@nestjs/common').ExecutionContext) => {
          const req = ctx.switchToHttp().getRequest<{ user: Partial<User> }>();
          req.user = mockUser;
          return true;
        },
      })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: import('@nestjs/common').ExecutionContext) => {
          const req = ctx.switchToHttp().getRequest<{ user: Partial<User> }>();
          req.user = mockUser;
          return true;
        },
      })
      .compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
    jest.clearAllMocks();
    mockAuthService.login.mockResolvedValue({
      access_token: 'mock.jwt.token',
      expires_in: 900,
    });
    mockAuthService.refresh.mockResolvedValue({
      access_token: 'new.mock.jwt',
      expires_in: 900,
    });
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /auth/login', () => {
    it('should return 200 with access_token on valid credentials', async () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@cocms.io', password: 's3cr3t' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('access_token');
          expect(body).toHaveProperty('expires_in', 900);
        });
    });

    it('should return 400 when email is missing', async () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ password: 's3cr3t' })
        .expect(400);
    });

    it('should return 400 when password is missing', async () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@cocms.io' })
        .expect(400);
    });
  });

  describe('POST /auth/refresh', () => {
    it('should return 200 with new access_token', async () => {
      return request(app.getHttpServer())
        .post('/auth/refresh')
        .set('Cookie', ['refresh_token=valid.refresh.token'])
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('access_token');
        });
    });

    it('should return 401 when refresh token cookie is missing', async () => {
      return request(app.getHttpServer())
        .post('/auth/refresh')
        .expect(401);
    });
  });

  describe('DELETE /auth/logout', () => {
    it('should return 204', async () => {
      return request(app.getHttpServer())
        .delete('/auth/logout')
        .set('Cookie', ['refresh_token=valid.refresh.token'])
        .expect(204);
    });
  });

  describe('GET /auth/me', () => {
    it('should return 200 with user payload', async () => {
      return request(app.getHttpServer())
        .get('/auth/me')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('email', 'admin@cocms.io');
        });
    });
  });
});
