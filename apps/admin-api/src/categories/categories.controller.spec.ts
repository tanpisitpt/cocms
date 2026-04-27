import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';

const mockUser: Partial<User> = {
  id: 'user-uuid-1',
  fullName: 'Admin',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
};

const mockCategory = {
  id: 'cat-uuid-1',
  name: 'Technology',
  slug: 'technology',
  description: null,
  parentId: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockCategoriesService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('CategoriesController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: mockCategoriesService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: import('@nestjs/common').ExecutionContext) => {
          const req = ctx.switchToHttp().getRequest<{ user: Partial<User> }>();
          req.user = mockUser;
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
    mockCategoriesService.findAll.mockResolvedValue([mockCategory]);
    mockCategoriesService.findOne.mockResolvedValue(mockCategory);
    mockCategoriesService.create.mockResolvedValue(mockCategory);
    mockCategoriesService.update.mockResolvedValue(mockCategory);
    mockCategoriesService.remove.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /categories', () => {
    it('should return 200 with category list', async () => {
      return request(app.getHttpServer())
        .get('/categories')
        .expect(200)
        .expect(({ body }) => {
          expect(Array.isArray(body)).toBe(true);
          expect(body).toHaveLength(1);
        });
    });
  });

  describe('POST /categories', () => {
    it('should return 201 with created category', async () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({ name: 'Technology' })
        .expect(201)
        .expect(({ body }) => {
          expect(body).toHaveProperty('slug', 'technology');
        });
    });

    it('should return 400 when name is missing', async () => {
      return request(app.getHttpServer())
        .post('/categories')
        .send({ description: 'no name' })
        .expect(400);
    });
  });

  describe('GET /categories/:id', () => {
    it('should return 200 with category', async () => {
      return request(app.getHttpServer())
        .get('/categories/cat-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'cat-uuid-1');
        });
    });
  });

  describe('PATCH /categories/:id', () => {
    it('should return 200 with updated category', async () => {
      return request(app.getHttpServer())
        .patch('/categories/cat-uuid-1')
        .send({ name: 'Tech' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'cat-uuid-1');
        });
    });
  });

  describe('DELETE /categories/:id', () => {
    it('should return 204 on successful delete', async () => {
      return request(app.getHttpServer())
        .delete('/categories/cat-uuid-1')
        .expect(204);
    });
  });
});
