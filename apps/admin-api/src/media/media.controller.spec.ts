import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { FileUploadInterceptor } from './interceptors/file-upload.interceptor';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';

const mockUser: Partial<User> = {
  id: 'user-uuid-1',
  fullName: 'Admin',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
};

const mockMediaFile = {
  id: 'media-uuid-1',
  name: 'abc123.jpg',
  originalName: 'photo.jpg',
  mimeType: 'image/jpeg',
  fileSize: 102400,
  storagePath: 'uploads/abc123.jpg',
  uploadedById: 'user-uuid-1',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockFile: Partial<Express.Multer.File> = {
  fieldname: 'file',
  originalname: 'photo.jpg',
  mimetype: 'image/jpeg',
  size: 102400,
  filename: 'abc123.jpg',
  path: 'uploads/abc123.jpg',
};

class FileInterceptorMock implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) {
    const req = ctx.switchToHttp().getRequest<{ file: Partial<Express.Multer.File> }>();
    req.file = mockFile;
    return next.handle();
  }
}

const mockMediaService = {
  upload: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

describe('MediaController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [{ provide: MediaService, useValue: mockMediaService }],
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
      .overrideInterceptor(FileUploadInterceptor)
      .useClass(FileInterceptorMock)
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    jest.clearAllMocks();
    mockMediaService.upload.mockResolvedValue(mockMediaFile);
    mockMediaService.findAll.mockResolvedValue({
      data: [mockMediaFile],
      total: 1,
      page: 1,
      limit: 20,
    });
    mockMediaService.findOne.mockResolvedValue(mockMediaFile);
    mockMediaService.remove.mockResolvedValue({ warnings: [] });
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /media/upload', () => {
    it('should return 201 with uploaded media file', async () => {
      return request(app.getHttpServer())
        .post('/media/upload')
        .expect(201)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'media-uuid-1');
          expect(body).toHaveProperty('mimeType', 'image/jpeg');
        });
    });
  });

  describe('GET /media', () => {
    it('should return 200 with paginated media list', async () => {
      return request(app.getHttpServer())
        .get('/media')
        .expect(200)
        .expect(({ body }) => {
          expect(body.data).toHaveLength(1);
          expect(body.total).toBe(1);
        });
    });
  });

  describe('GET /media/:id', () => {
    it('should return 200 with media metadata', async () => {
      return request(app.getHttpServer())
        .get('/media/media-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('id', 'media-uuid-1');
        });
    });
  });

  describe('DELETE /media/:id', () => {
    it('should return 200 with empty warnings when file is not in use', async () => {
      return request(app.getHttpServer())
        .delete('/media/media-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveProperty('warnings');
          expect(body.warnings).toHaveLength(0);
        });
    });

    it('should return 200 with warnings when file is in use', async () => {
      mockMediaService.remove.mockResolvedValue({ warnings: ['Post: My Post'] });
      return request(app.getHttpServer())
        .delete('/media/media-uuid-1')
        .expect(200)
        .expect(({ body }) => {
          expect(body.warnings).toHaveLength(1);
        });
    });
  });
});
