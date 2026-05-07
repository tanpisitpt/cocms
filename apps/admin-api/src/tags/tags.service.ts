import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import slugify from 'slugify';
import { Tag } from './entities/tag.entity';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepo: Repository<Tag>,
  ) {}

  findAll(): Promise<Tag[]> {
    return this.tagRepo.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Tag> {
    const tag = await this.tagRepo.findOne({ where: { id } });
    if (!tag) throw new NotFoundException(`Tag ${id} not found`);
    return tag;
  }

  async create(dto: CreateTagDto): Promise<Tag> {
    const slug = dto.slug ?? slugify(dto.name, { lower: true, strict: true });
    const existing = await this.tagRepo.findOne({ where: { slug } });
    if (existing) throw new UnprocessableEntityException(`Slug '${slug}' is already taken`);
    const tag = this.tagRepo.create({
      name: dto.name,
      slug,
      description: dto.description ?? null,
    });
    return this.tagRepo.save(tag);
  }

  async update(id: string, dto: UpdateTagDto): Promise<Tag> {
    const tag = await this.findOne(id);
    if (dto.slug && dto.slug !== tag.slug) {
      const collision = await this.tagRepo.findOne({ where: { slug: dto.slug } });
      if (collision) throw new UnprocessableEntityException(`Slug '${dto.slug}' is already taken`);
      tag.slug = dto.slug;
    }
    if (dto.name !== undefined) tag.name = dto.name;
    if (dto.description !== undefined) tag.description = dto.description ?? null;
    return this.tagRepo.save(tag);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.tagRepo.delete(id);
  }
}
