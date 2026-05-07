import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User, UserRole, UserStatus } from './entities/user.entity';

const mockRequestUser: Partial<User> = {
  id: 'admin-uuid',
  fullName: 'Admin User',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
};

const mockUser = {
  id: 'user-uuid-1',
  fullName: 'Alice Editor',
  email: 'alice@cocms.io',
  role: UserRole.EDITOR,
  status: UserStatus.ACTIVE,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockUsersService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  reactivate: jest.fn(),
  deactivate: jest.fn(),
};

describe('UsersController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: import('@nestjs/common').ExecutionContext) => {
          const req = ctx.switchToHttp().getRequest<{ user: Partial<User> }>();
          req.user = mockRequestUser;
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    jest.clearAllMocks();
    mockUsersService.findAll.mockResolvedValue([mockUser]);
    mockUsersService.findOne.mockResolvedValue(mockUser);
    mockUsersService.create.mockResolvedValue(mockUser);
    mockUsersService.update.mockResolvedValue(mockUser);
    mockUsersService.reactivate.mockResolvedValue(undefined);
    mockUsersService.deactivate.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /users', () => {
    it('should return 200 with user list', async () => {
      return request(app.getHttpServer())
        .get('/users')
        .expect(200)
        .expect(({ body }) => {
          expect(Array.isArray(body)).toBe(true);
          expect(body).toHaveLength(1);
        });
    });
  });

  describe('POST /users', () => {
    it('should return 201 with created user', async () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({
          full_name: 'New Editor',
          email: 'new@cocms.io',
          password: 'password123',
          role: UserRole.EDITOR,
        })
        .expect(201)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'user-uuid-1');
        });
    });

    it('should return 400 when required fields are missing', async () => {
      return request(app.getHttpServer())
        .post('/users')
        .send({ full_name: 'No Email Or Password' })
        .expect(400);
    });
  });

  describe('GET /users/:id', () => {
    it('should return 200 with the user', async () => {
      return request(app.getHttpServer())
        .get('/users/user-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'user-uuid-1');
        });
    });
  });

  describe('PATCH /users/:id', () => {
    it('should return 200 with updated user', async () => {
      return request(app.getHttpServer())
        .patch('/users/user-uuid-1')
        .send({ full_name: 'Alice Updated' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'user-uuid-1');
        });
    });
  });

  describe('PATCH /users/:id/reactivate', () => {
    it('should return 204 after successful reactivation', async () => {
      return request(app.getHttpServer())
        .patch('/users/user-uuid-1/reactivate')
        .expect(204);
    });
  });

  describe('PATCH /users/:id/deactivate', () => {
    it('should return 204 after successful deactivation', async () => {
      return request(app.getHttpServer())
        .patch('/users/user-uuid-1/deactivate')
        .expect(204);
    });
  });
});
