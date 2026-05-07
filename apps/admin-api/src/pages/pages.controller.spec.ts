import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { PagesController } from './pages.controller';
import { PagesService } from './pages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { PageStatus } from './entities/page.entity';

const mockUser: Partial<User> = {
  id: 'user-uuid-1',
  fullName: 'Admin',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
};

const mockPage = {
  id: 'page-uuid-1',
  title: 'About Us',
  slug: 'about-us',
  content: '<p>About</p>',
  status: PageStatus.DRAFT,
  author: { id: 'user-uuid-1', fullName: 'Admin' },
  parentId: null,
  featuredImageId: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockPagesService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('PagesController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PagesController],
      providers: [{ provide: PagesService, useValue: mockPagesService }],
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
    mockPagesService.create.mockResolvedValue(mockPage);
    mockPagesService.findAll.mockResolvedValue({
      data: [mockPage],
      meta: { total: 1, page: 1, limit: 20, total_pages: 1 },
    });
    mockPagesService.findOne.mockResolvedValue(mockPage);
    mockPagesService.update.mockResolvedValue(mockPage);
    mockPagesService.remove.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /pages', () => {
    it('should return 200 with paginated pages', async () => {
      return request(app.getHttpServer())
        .get('/pages')
        .expect(200)
        .expect(({ body }) => {
          expect(body.data).toHaveLength(1);
          expect(body.meta).toHaveProperty('total', 1);
        });
    });
  });

  describe('POST /pages', () => {
    it('should return 201 with created page', async () => {
      return request(app.getHttpServer())
        .post('/pages')
        .send({ title: 'About Us', content: '<p>About</p>' })
        .expect(201)
        .expect(({ body }) => {
          expect(body).toHaveProperty('slug', 'about-us');
        });
    });

    it('should return 400 when title is missing', async () => {
      return request(app.getHttpServer())
        .post('/pages')
        .send({ content: 'body only' })
        .expect(400);
    });
  });

  describe('GET /pages/:id', () => {
    it('should return 200 with page', async () => {
      return request(app.getHttpServer())
        .get('/pages/page-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'page-uuid-1');
        });
    });
  });

  describe('PATCH /pages/:id', () => {
    it('should return 200 with updated page', async () => {
      return request(app.getHttpServer())
        .patch('/pages/page-uuid-1')
        .send({ title: 'Updated Title' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'page-uuid-1');
        });
    });
  });

  describe('DELETE /pages/:id', () => {
    it('should return 204 on successful delete', async () => {
      return request(app.getHttpServer())
        .delete('/pages/page-uuid-1')
        .expect(204);
    });
  });
});
