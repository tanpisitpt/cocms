jest.mock('fs/promises', () => ({
  unlink: jest.fn().mockResolvedValue(undefined),
  mkdir: jest.fn().mockResolvedValue(undefined),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { unlink } from 'fs/promises';
import { MediaService } from './media.service';
import { MediaFile } from './entities/media-file.entity';
import { Post } from '../posts/entities/post.entity';
import { Page } from '../pages/entities/page.entity';
import { UserRole } from '../users/entities/user.entity';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

const mockMediaFile = {
  id: 'media-uuid-1',
  name: 'abc123.jpg',
  originalName: 'photo.jpg',
  mimeType: 'image/jpeg',
  fileSize: 102400,
  storagePath: 'uploads/abc123.jpg',
  uploadedById: 'user-uuid-1',
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as MediaFile;

const mockAdminPayload: JwtPayload = {
  sub: 'admin-uuid-1',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
};

const mockAuthorPayload: JwtPayload = {
  sub: 'user-uuid-1',
  email: 'author@cocms.io',
  role: UserRole.AUTHOR,
};

const mockOtherAuthorPayload: JwtPayload = {
  sub: 'other-uuid-9',
  email: 'other@cocms.io',
  role: UserRole.AUTHOR,
};

const mockMediaRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  delete: jest.fn(),
};

const mockPostRepo = {
  find: jest.fn(),
  update: jest.fn(),
};

const mockPageRepo = {
  find: jest.fn(),
  update: jest.fn(),
};

describe('MediaService', () => {
  let service: MediaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaService,
        { provide: getRepositoryToken(MediaFile), useValue: mockMediaRepo },
        { provide: getRepositoryToken(Post), useValue: mockPostRepo },
        { provide: getRepositoryToken(Page), useValue: mockPageRepo },
      ],
    }).compile();

    service = module.get<MediaService>(MediaService);
    jest.resetAllMocks();
    (unlink as jest.Mock).mockResolvedValue(undefined);
  });

  describe('upload', () => {
    it('should create and return a media file entity', async () => {
      const mockFile = {
        originalname: 'photo.jpg',
        mimetype: 'image/jpeg',
        size: 102400,
        filename: 'abc123.jpg',
        path: 'uploads/abc123.jpg',
      } as Express.Multer.File;

      mockMediaRepo.create.mockReturnValue(mockMediaFile);
      mockMediaRepo.save.mockResolvedValue(mockMediaFile);

      const result = await service.upload(mockFile, 'user-uuid-1');

      expect(mockMediaRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          originalName: 'photo.jpg',
          mimeType: 'image/jpeg',
          fileSize: 102400,
          uploadedById: 'user-uuid-1',
        }),
      );
      expect(mockMediaRepo.save).toHaveBeenCalled();
      expect(result).toEqual(mockMediaFile);
    });
  });

  describe('findAll', () => {
    it('should return paginated media files', async () => {
      mockMediaRepo.findAndCount.mockResolvedValue([[mockMediaFile], 1]);
      const result = await service.findAll({});
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should filter by mimeType when provided', async () => {
      mockMediaRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.findAll({ mimeType: 'image/jpeg' });
      expect(mockMediaRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ mimeType: 'image/jpeg' }),
        }),
      );
    });

    it('should cap limit at 100', async () => {
      mockMediaRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.findAll({ limit: 999 });
      expect(mockMediaRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a media file by id', async () => {
      mockMediaRepo.findOne.mockResolvedValue(mockMediaFile);
      const result = await service.findOne('media-uuid-1');
      expect(result).toEqual(mockMediaFile);
    });

    it('should throw NotFoundException when file does not exist', async () => {
      mockMediaRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a file with no warnings when not in use', async () => {
      mockMediaRepo.findOne.mockResolvedValue(mockMediaFile);
      mockPostRepo.find.mockResolvedValue([]);
      mockPageRepo.find.mockResolvedValue([]);
      mockPostRepo.update.mockResolvedValue({ affected: 0 });
      mockPageRepo.update.mockResolvedValue({ affected: 0 });
      mockMediaRepo.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove('media-uuid-1', mockAdminPayload);

      expect(result.warnings).toHaveLength(0);
      expect(mockMediaRepo.delete).toHaveBeenCalledWith('media-uuid-1');
      expect(unlink).toHaveBeenCalledWith(expect.stringContaining('abc123.jpg'));
    });

    it('should return warnings when file is used as featured image on posts', async () => {
      mockMediaRepo.findOne.mockResolvedValue(mockMediaFile);
      mockPostRepo.find.mockResolvedValue([{ id: 'post-1', title: 'My Post' }]);
      mockPageRepo.find.mockResolvedValue([]);
      mockPostRepo.update.mockResolvedValue({ affected: 1 });
      mockPageRepo.update.mockResolvedValue({ affected: 0 });
      mockMediaRepo.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove('media-uuid-1', mockAdminPayload);

      expect(result.warnings).toEqual(expect.arrayContaining([expect.stringContaining('My Post')]));
      expect(mockPostRepo.update).toHaveBeenCalledWith(
        { featuredImageId: 'media-uuid-1' },
        { featuredImageId: null },
      );
    });

    it('should return warnings when file is used as featured image on pages', async () => {
      mockMediaRepo.findOne.mockResolvedValue(mockMediaFile);
      mockPostRepo.find.mockResolvedValue([]);
      mockPageRepo.find.mockResolvedValue([{ id: 'page-1', title: 'About Us' }]);
      mockPostRepo.update.mockResolvedValue({ affected: 0 });
      mockPageRepo.update.mockResolvedValue({ affected: 1 });
      mockMediaRepo.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove('media-uuid-1', mockAdminPayload);

      expect(result.warnings).toEqual(expect.arrayContaining([expect.stringContaining('About Us')]));
    });

    it('should allow Author to delete their own file', async () => {
      const ownFile = { ...mockMediaFile, uploadedById: 'user-uuid-1' };
      mockMediaRepo.findOne.mockResolvedValue(ownFile);
      mockPostRepo.find.mockResolvedValue([]);
      mockPageRepo.find.mockResolvedValue([]);
      mockPostRepo.update.mockResolvedValue({ affected: 0 });
      mockPageRepo.update.mockResolvedValue({ affected: 0 });
      mockMediaRepo.delete.mockResolvedValue({ affected: 1 });

      await expect(service.remove('media-uuid-1', mockAuthorPayload)).resolves.not.toThrow();
    });

    it('should throw ForbiddenException when Author tries to delete another user file', async () => {
      mockMediaRepo.findOne.mockResolvedValue(mockMediaFile);
      await expect(service.remove('media-uuid-1', mockOtherAuthorPayload)).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when file does not exist', async () => {
      mockMediaRepo.findOne.mockResolvedValue(null);
      await expect(service.remove('non-existent', mockAdminPayload)).rejects.toThrow(NotFoundException);
    });
  });
});
