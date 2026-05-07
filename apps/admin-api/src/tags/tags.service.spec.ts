import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { TagsService } from './tags.service';
import { Tag } from './entities/tag.entity';

const mockTag = {
  id: 'tag-uuid-1',
  name: 'Machine Learning',
  slug: 'machine-learning',
  description: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as Tag;

const mockRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
};

describe('TagsService', () => {
  let service: TagsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TagsService,
        { provide: getRepositoryToken(Tag), useValue: mockRepo },
      ],
    }).compile();
    service = module.get<TagsService>(TagsService);
    jest.resetAllMocks();
  });

  describe('findAll', () => {
    it('should return all tags ordered by name', async () => {
      mockRepo.find.mockResolvedValue([mockTag]);
      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(mockRepo.find).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a tag by id', async () => {
      mockRepo.findOne.mockResolvedValue(mockTag);
      const result = await service.findOne('tag-uuid-1');
      expect(result).toEqual(mockTag);
    });

    it('should throw NotFoundException when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create with auto-generated slug from name', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      mockRepo.create.mockReturnValue(mockTag);
      mockRepo.save.mockResolvedValue(mockTag);
      const result = await service.create({ name: 'Machine Learning' });
      expect(result).toHaveProperty('slug');
      expect(mockRepo.save).toHaveBeenCalled();
    });

    it('should use provided slug if given', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const tag = { ...mockTag, slug: 'ml' };
      mockRepo.create.mockReturnValue(tag);
      mockRepo.save.mockResolvedValue(tag);
      const result = await service.create({ name: 'Machine Learning', slug: 'ml' });
      expect(result.slug).toBe('ml');
    });

    it('should throw UnprocessableEntityException on duplicate slug', async () => {
      mockRepo.findOne.mockResolvedValue(mockTag);
      await expect(service.create({ name: 'Machine Learning' })).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });

  describe('update', () => {
    it('should update a tag', async () => {
      const updated = { ...mockTag, name: 'AI/ML' };
      mockRepo.findOne.mockResolvedValueOnce(mockTag);
      mockRepo.save.mockResolvedValue(updated);
      const result = await service.update('tag-uuid-1', { name: 'AI/ML' });
      expect(result.name).toBe('AI/ML');
    });

    it('should throw UnprocessableEntityException on slug collision during update', async () => {
      mockRepo.findOne
        .mockResolvedValueOnce(mockTag)
        .mockResolvedValueOnce({ ...mockTag, id: 'other-id', slug: 'taken-slug' });
      await expect(
        service.update('tag-uuid-1', { slug: 'taken-slug' }),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });

  describe('remove', () => {
    it('should delete a tag (pivot rows cascade via DB FK)', async () => {
      mockRepo.findOne.mockResolvedValue(mockTag);
      mockRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove('tag-uuid-1')).resolves.not.toThrow();
      expect(mockRepo.delete).toHaveBeenCalledWith('tag-uuid-1');
    });

    it('should throw NotFoundException when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
    });
  });
});
