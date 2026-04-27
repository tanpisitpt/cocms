import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnprocessableEntityException, NotFoundException } from '@nestjs/common';
import { PagesService } from './pages.service';
import { Page, PageStatus } from './entities/page.entity';

const mockPage = {
  id: 'page-uuid-1',
  title: 'About Us',
  slug: 'about-us',
  content: '<p>About</p>',
  status: PageStatus.DRAFT,
  authorId: 'user-uuid-1',
  parentId: null,
  featuredImageId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as Page;

const mockPageRepo = {
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
};

describe('PagesService', () => {
  let service: PagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PagesService,
        { provide: getRepositoryToken(Page), useValue: mockPageRepo },
      ],
    }).compile();
    service = module.get<PagesService>(PagesService);
    jest.resetAllMocks();
  });

  describe('create', () => {
    it('should create a page with auto-generated slug from title', async () => {
      mockPageRepo.findOne.mockResolvedValue(null);
      mockPageRepo.create.mockReturnValue(mockPage);
      mockPageRepo.save.mockResolvedValue(mockPage);
      const result = await service.create({ title: 'About Us', content: '' }, 'user-uuid-1');
      expect(result).toHaveProperty('slug');
      expect(mockPageRepo.save).toHaveBeenCalled();
    });

    it('should use provided slug if given', async () => {
      mockPageRepo.findOne.mockResolvedValue(null);
      mockPageRepo.create.mockReturnValue({ ...mockPage, slug: 'custom-slug' });
      mockPageRepo.save.mockResolvedValue({ ...mockPage, slug: 'custom-slug' });
      const result = await service.create({ title: 'X', content: '', slug: 'custom-slug' }, 'user-uuid-1');
      expect(result.slug).toBe('custom-slug');
    });

    it('should throw UnprocessableEntityException on duplicate slug', async () => {
      mockPageRepo.findOne.mockResolvedValue(mockPage);
      await expect(
        service.create({ title: 'About Us', content: '' }, 'user-uuid-1'),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('findAll', () => {
    it('should return paginated pages', async () => {
      mockPageRepo.findAndCount.mockResolvedValue([[mockPage], 1]);
      const result = await service.findAll({});
      expect(result.meta.total).toBe(1);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(20);
      expect(result.data).toHaveLength(1);
    });

    it('should filter by status', async () => {
      mockPageRepo.findAndCount.mockResolvedValue([[mockPage], 1]);
      await service.findAll({ status: PageStatus.DRAFT });
      expect(mockPageRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: PageStatus.DRAFT }),
        }),
      );
    });

    it('should filter by parent_id', async () => {
      mockPageRepo.findAndCount.mockResolvedValue([[mockPage], 1]);
      await service.findAll({ parent_id: 'parent-uuid' });
      expect(mockPageRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ parentId: 'parent-uuid' }),
        }),
      );
    });

    it('should cap limit at 100', async () => {
      mockPageRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.findAll({ limit: 999 });
      expect(mockPageRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a page by id', async () => {
      mockPageRepo.findOne.mockResolvedValue(mockPage);
      const result = await service.findOne('page-uuid-1');
      expect(result).toEqual(mockPage);
    });

    it('should throw NotFoundException when page does not exist', async () => {
      mockPageRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a page', async () => {
      const updatedPage = { ...mockPage, title: 'Updated' };
      mockPageRepo.findOne.mockResolvedValueOnce(mockPage);
      mockPageRepo.save.mockResolvedValue(updatedPage);
      const result = await service.update('page-uuid-1', { title: 'Updated' });
      expect(result.title).toBe('Updated');
    });

    it('should throw UnprocessableEntityException on slug collision during update', async () => {
      const pageToUpdate = { ...mockPage, slug: 'original-slug' };
      mockPageRepo.findOne
        .mockResolvedValueOnce(pageToUpdate)
        .mockResolvedValueOnce({ ...mockPage, id: 'other-page', slug: 'taken-slug' });
      await expect(
        service.update('page-uuid-1', { slug: 'taken-slug' }),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('remove', () => {
    it('should delete a page', async () => {
      mockPageRepo.findOne.mockResolvedValue(mockPage);
      mockPageRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove('page-uuid-1')).resolves.not.toThrow();
      expect(mockPageRepo.delete).toHaveBeenCalledWith('page-uuid-1');
    });

    it('should throw NotFoundException when page does not exist', async () => {
      mockPageRepo.findOne.mockResolvedValue(null);
      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
    });
  });
});
