import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import slugify from 'slugify';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  findAll(): Promise<Category[]> {
    return this.categoryRepo.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Category> {
    const category = await this.categoryRepo.findOne({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return category;
  }

  async create(dto: CreateCategoryDto): Promise<Category> {
    const slug = dto.slug ?? slugify(dto.name, { lower: true, strict: true });
    const existing = await this.categoryRepo.findOne({ where: { slug } });
    if (existing) throw new UnprocessableEntityException(`Slug '${slug}' is already taken`);
    const category = this.categoryRepo.create({
      name: dto.name,
      slug,
      description: dto.description ?? null,
      parentId: dto.parent_id ?? null,
    });
    return this.categoryRepo.save(category);
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    if (dto.slug && dto.slug !== category.slug) {
      const collision = await this.categoryRepo.findOne({ where: { slug: dto.slug } });
      if (collision) throw new UnprocessableEntityException(`Slug '${dto.slug}' is already taken`);
      category.slug = dto.slug;
    }
    if (dto.name !== undefined) category.name = dto.name;
    if (dto.description !== undefined) category.description = dto.description ?? null;
    if (dto.parent_id !== undefined) category.parentId = dto.parent_id ?? null;
    return this.categoryRepo.save(category);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.categoryRepo.delete(id);
  }
}
