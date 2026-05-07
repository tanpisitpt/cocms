import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { PostStatus } from './entities/post.entity';

const mockUser: Partial<User> = {
  id: 'user-uuid-1',
  fullName: 'Admin',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
};

const mockPost = {
  id: 'post-uuid-1',
  title: 'Hello World',
  slug: 'hello-world',
  content: '<p>Hello</p>',
  status: PostStatus.DRAFT,
  author: { id: 'user-uuid-1', fullName: 'Admin' },
  categories: [],
  tags: [],
  featuredImageId: null,
  scheduledAt: null,
  publishedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockPostsService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('PostsController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PostsController],
      providers: [{ provide: PostsService, useValue: mockPostsService }],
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
    mockPostsService.create.mockResolvedValue(mockPost);
    mockPostsService.findAll.mockResolvedValue({
      data: [mockPost],
      meta: { total: 1, page: 1, limit: 20, total_pages: 1 },
    });
    mockPostsService.findOne.mockResolvedValue(mockPost);
    mockPostsService.update.mockResolvedValue(mockPost);
    mockPostsService.remove.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /posts', () => {
    it('should return 200 with paginated posts', async () => {
      return request(app.getHttpServer())
        .get('/posts')
        .expect(200)
        .expect(({ body }) => {
          expect(body.data).toHaveLength(1);
          expect(body.meta).toHaveProperty('total', 1);
        });
    });
  });

  describe('POST /posts', () => {
    it('should return 201 with created post', async () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({ title: 'Hello World', content: '<p>Hello</p>' })
        .expect(201)
        .expect(({ body }) => {
          expect(body).toHaveProperty('slug', 'hello-world');
        });
    });

    it('should return 400 when title is missing', async () => {
      return request(app.getHttpServer())
        .post('/posts')
        .send({ content: 'body only' })
        .expect(400);
    });
  });

  describe('GET /posts/:id', () => {
    it('should return 200 with post', async () => {
      return request(app.getHttpServer())
        .get('/posts/post-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'post-uuid-1');
        });
    });
  });

  describe('PATCH /posts/:id', () => {
    it('should return 200 with updated post', async () => {
      return request(app.getHttpServer())
        .patch('/posts/post-uuid-1')
        .send({ title: 'Updated Title' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'post-uuid-1');
        });
    });
  });

  describe('DELETE /posts/:id', () => {
    it('should return 204 on successful delete', async () => {
      return request(app.getHttpServer())
        .delete('/posts/post-uuid-1')
        .expect(204);
    });
  });
});
