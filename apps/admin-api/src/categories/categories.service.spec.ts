import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';

const mockCategory = {
  id: 'cat-uuid-1',
  name: 'Technology',
  slug: 'technology',
  description: null,
  parentId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as Category;

const mockRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
};

describe('CategoriesService', () => {
  let service: CategoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: getRepositoryToken(Category), useValue: mockRepo },
      ],
    }).compile();
    service = module.get<CategoriesService>(CategoriesService);
    jest.resetAllMocks();
  });

  describe('findAll', () => {
    it('should return all categories ordered by name', async () => {
      mockRepo.find.mockResolvedValue([mockCategory]);
      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(mockRepo.find).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a category by id', async () => {
      mockRepo.findOne.mockResolvedValue(mockCategory);
      const result = await service.findOne('cat-uuid-1');
      expect(result).toEqual(mockCategory);
    });

    it('should throw NotFoundException when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create with auto-generated slug from name', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      mockRepo.create.mockReturnValue(mockCategory);
      mockRepo.save.mockResolvedValue(mockCategory);
      const result = await service.create({ name: 'Technology' });
      expect(result).toHaveProperty('slug');
      expect(mockRepo.save).toHaveBeenCalled();
    });

    it('should use provided slug if given', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const cat = { ...mockCategory, slug: 'tech' };
      mockRepo.create.mockReturnValue(cat);
      mockRepo.save.mockResolvedValue(cat);
      const result = await service.create({ name: 'Technology', slug: 'tech' });
      expect(result.slug).toBe('tech');
    });

    it('should throw UnprocessableEntityException on duplicate slug', async () => {
      mockRepo.findOne.mockResolvedValue(mockCategory);
      await expect(service.create({ name: 'Technology' })).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });

  describe('update', () => {
    it('should update a category', async () => {
      const updated = { ...mockCategory, name: 'Updated Tech' };
      mockRepo.findOne.mockResolvedValueOnce(mockCategory);
      mockRepo.save.mockResolvedValue(updated);
      const result = await service.update('cat-uuid-1', { name: 'Updated Tech' });
      expect(result.name).toBe('Updated Tech');
    });

    it('should throw UnprocessableEntityException on slug collision during update', async () => {
      mockRepo.findOne
        .mockResolvedValueOnce(mockCategory)
        .mockResolvedValueOnce({ ...mockCategory, id: 'other-id', slug: 'taken-slug' });
      await expect(
        service.update('cat-uuid-1', { slug: 'taken-slug' }),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('remove', () => {
    it('should delete a category (pivot rows cascade via DB FK)', async () => {
      mockRepo.findOne.mockResolvedValue(mockCategory);
      mockRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove('cat-uuid-1')).resolves.not.toThrow();
      expect(mockRepo.delete).toHaveBeenCalledWith('cat-uuid-1');
    });

    it('should throw NotFoundException when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
    });
  });
});
