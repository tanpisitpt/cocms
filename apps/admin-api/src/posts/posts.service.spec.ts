import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnprocessableEntityException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PostsService } from './posts.service';
import { Post, PostStatus } from './entities/post.entity';
import { Category } from '../categories/entities/category.entity';
import { Tag } from '../tags/entities/tag.entity';
import { UserRole } from '../users/entities/user.entity';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

const mockPost = {
  id: 'post-uuid-1',
  title: 'Hello World',
  slug: 'hello-world',
  content: '<p>Hello</p>',
  status: PostStatus.DRAFT,
  authorId: 'user-uuid-1',
  featuredImageId: null,
  scheduledAt: null,
  publishedAt: null,
  categories: [],
  tags: [],
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as Post;

const mockAuthorPayload: JwtPayload = {
  sub: 'user-uuid-1',
  email: 'alice@cocms.io',
  role: UserRole.AUTHOR,
};

const mockAdminPayload: JwtPayload = {
  sub: 'admin-uuid-1',
  email: 'admin@cocms.io',
  role: UserRole.ADMIN,
};

const mockPostRepo = {
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
  findBy: jest.fn(),
};

const mockCategoryRepo = { findBy: jest.fn().mockResolvedValue([]) };
const mockTagRepo = { findBy: jest.fn().mockResolvedValue([]) };

describe('PostsService', () => {
  let service: PostsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: getRepositoryToken(Post), useValue: mockPostRepo },
        { provide: getRepositoryToken(Category), useValue: mockCategoryRepo },
        { provide: getRepositoryToken(Tag), useValue: mockTagRepo },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
    jest.resetAllMocks();
    mockCategoryRepo.findBy.mockResolvedValue([]);
    mockTagRepo.findBy.mockResolvedValue([]);
  });

  describe('create', () => {
    it('should create a post with auto-generated slug from title', async () => {
      mockPostRepo.findOne.mockResolvedValue(null);
      mockPostRepo.create.mockReturnValue(mockPost);
      mockPostRepo.save.mockResolvedValue(mockPost);

      const result = await service.create({ title: 'Hello World', content: '' }, 'user-uuid-1');
      expect(result).toHaveProperty('slug');
      expect(mockPostRepo.save).toHaveBeenCalled();
    });

    it('should use provided slug if given', async () => {
      mockPostRepo.findOne.mockResolvedValue(null);
      mockPostRepo.create.mockReturnValue({ ...mockPost, slug: 'custom-slug' });
      mockPostRepo.save.mockResolvedValue({ ...mockPost, slug: 'custom-slug' });

      const result = await service.create({ title: 'Hello', content: '', slug: 'custom-slug' }, 'user-uuid-1');
      expect(result.slug).toBe('custom-slug');
    });

    it('should throw UnprocessableEntityException on duplicate slug', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      await expect(
        service.create({ title: 'Hello World', content: '' }, 'user-uuid-1'),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('findAll', () => {
    it('should return paginated posts', async () => {
      mockPostRepo.findAndCount.mockResolvedValue([[mockPost], 1]);
      const result = await service.findAll({});
      expect(result.meta.total).toBe(1);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(20);
      expect(result.data).toHaveLength(1);
    });

    it('should filter by status', async () => {
      mockPostRepo.findAndCount.mockResolvedValue([[mockPost], 1]);
      await service.findAll({ status: PostStatus.DRAFT });
      expect(mockPostRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: PostStatus.DRAFT }),
        }),
      );
    });

    it('should restrict Author role to their own posts', async () => {
      mockPostRepo.findAndCount.mockResolvedValue([[mockPost], 1]);
      await service.findAll({}, mockAuthorPayload);
      expect(mockPostRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ authorId: 'user-uuid-1' }),
        }),
      );
    });

    it('should allow Admin to filter by any author_id', async () => {
      mockPostRepo.findAndCount.mockResolvedValue([[mockPost], 1]);
      await service.findAll({ author_id: 'some-other-author' }, mockAdminPayload);
      expect(mockPostRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ authorId: 'some-other-author' }),
        }),
      );
    });

    it('should cap limit at 100', async () => {
      mockPostRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.findAll({ limit: 999 });
      expect(mockPostRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a post by id', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      const result = await service.findOne('post-uuid-1');
      expect(result).toEqual(mockPost);
    });

    it('should throw NotFoundException when post does not exist', async () => {
      mockPostRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when Author requests another author post', async () => {
      const otherAuthorPost = { ...mockPost, authorId: 'other-user-uuid' };
      mockPostRepo.findOne.mockResolvedValue(otherAuthorPost);
      await expect(service.findOne('post-uuid-1', mockAuthorPayload)).rejects.toThrow(NotFoundException);
    });

    it('should allow Author to access their own post', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      const result = await service.findOne('post-uuid-1', mockAuthorPayload);
      expect(result).toEqual(mockPost);
    });
  });

  describe('update', () => {
    it('should update a post', async () => {
      const updatedPost = { ...mockPost, title: 'Updated Title' };
      mockPostRepo.findOne.mockResolvedValueOnce(mockPost);
      mockPostRepo.save.mockResolvedValue(updatedPost);

      const result = await service.update('post-uuid-1', { title: 'Updated Title' });
      expect(result.title).toBe('Updated Title');
    });

    it('should throw UnprocessableEntityException on slug collision during update', async () => {
      const postToUpdate = { ...mockPost, slug: 'original-slug' };
      mockPostRepo.findOne
        .mockResolvedValueOnce(postToUpdate)
        .mockResolvedValueOnce({ ...mockPost, id: 'other-post', slug: 'taken-slug' });

      await expect(
        service.update('post-uuid-1', { slug: 'taken-slug' }),
      ).rejects.toThrow(UnprocessableEntityException);
    });

    it('should throw ForbiddenException when Author updates another author post', async () => {
      const otherAuthorPost = { ...mockPost, authorId: 'other-user-uuid' };
      mockPostRepo.findOne.mockResolvedValue(otherAuthorPost);

      await expect(
        service.update('post-uuid-1', { title: 'X' }, mockAuthorPayload),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('should delete a post', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      mockPostRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove('post-uuid-1')).resolves.not.toThrow();
      expect(mockPostRepo.delete).toHaveBeenCalledWith('post-uuid-1');
    });

    it('should throw NotFoundException when post does not exist', async () => {
      mockPostRepo.findOne.mockResolvedValue(null);
      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when Author deletes another author post', async () => {
      const otherAuthorPost = { ...mockPost, authorId: 'other-user-uuid' };
      mockPostRepo.findOne.mockResolvedValue(otherAuthorPost);
      await expect(service.remove('post-uuid-1', mockAuthorPayload)).rejects.toThrow(ForbiddenException);
    });
  });
});
