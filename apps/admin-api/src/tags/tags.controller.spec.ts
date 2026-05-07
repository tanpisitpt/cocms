import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { TagsController } from './tags.controller';
import { TagsService } from './tags.service';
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

const mockTag = {
  id: 'tag-uuid-1',
  name: 'Machine Learning',
  slug: 'machine-learning',
  description: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockTagsService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('TagsController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TagsController],
      providers: [{ provide: TagsService, useValue: mockTagsService }],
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
    mockTagsService.findAll.mockResolvedValue([mockTag]);
    mockTagsService.findOne.mockResolvedValue(mockTag);
    mockTagsService.create.mockResolvedValue(mockTag);
    mockTagsService.update.mockResolvedValue(mockTag);
    mockTagsService.remove.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /tags', () => {
    it('should return 200 with tag list', async () => {
      return request(app.getHttpServer())
        .get('/tags')
        .expect(200)
        .expect(({ body }) => {
          expect(Array.isArray(body)).toBe(true);
          expect(body).toHaveLength(1);
        });
    });
  });

  describe('POST /tags', () => {
    it('should return 201 with created tag', async () => {
      return request(app.getHttpServer())
        .post('/tags')
        .send({ name: 'Machine Learning' })
        .expect(201)
        .expect(({ body }) => {
          expect(body).toHaveProperty('slug', 'machine-learning');
        });
    });

    it('should return 400 when name is missing', async () => {
      return request(app.getHttpServer())
        .post('/tags')
        .send({ description: 'no name' })
        .expect(400);
    });
  });

  describe('GET /tags/:id', () => {
    it('should return 200 with tag', async () => {
      return request(app.getHttpServer())
        .get('/tags/tag-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'tag-uuid-1');
        });
    });
  });

  describe('PATCH /tags/:id', () => {
    it('should return 200 with updated tag', async () => {
      return request(app.getHttpServer())
        .patch('/tags/tag-uuid-1')
        .send({ name: 'AI' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'tag-uuid-1');
        });
    });
  });

  describe('DELETE /tags/:id', () => {
    it('should return 204 on successful delete', async () => {
      return request(app.getHttpServer())
        .delete('/tags/tag-uuid-1')
        .expect(204);
    });
  });
});
