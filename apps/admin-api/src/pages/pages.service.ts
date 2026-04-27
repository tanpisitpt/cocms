import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import slugify from 'slugify';
import { Page, PageStatus } from './entities/page.entity';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';

export interface PageListMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PageListResult {
  data: Page[];
  meta: PageListMeta;
}

interface PageFilters {
  status?: PageStatus;
  author_id?: string;
  parent_id?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class PagesService {
  constructor(
    @InjectRepository(Page)
    private readonly pageRepo: Repository<Page>,
  ) {}

  async create(dto: CreatePageDto, authorId: string): Promise<Page> {
    const slug = dto.slug ?? slugify(dto.title, { lower: true, strict: true });

    const existing = await this.pageRepo.findOne({ where: { slug } });
    if (existing) {
      throw new UnprocessableEntityException(`Slug '${slug}' is already taken`);
    }

    const page = this.pageRepo.create({
      title: dto.title,
      content: dto.content ?? '',
      slug,
      status: dto.status,
      authorId,
      parentId: dto.parent_id ?? null,
      featuredImageId: dto.featured_image_id ?? null,
    });

    return this.pageRepo.save(page);
  }

  async findAll(filters: PageFilters): Promise<PageListResult> {
    const page = Math.max(filters.page ?? 1, 1);
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (filters.status) where['status'] = filters.status;
    if (filters.author_id) where['authorId'] = filters.author_id;
    if (filters.parent_id) where['parentId'] = filters.parent_id;

    const [data, total] = await this.pageRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data,
      meta: { total, page, limit, total_pages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string): Promise<Page> {
    const page = await this.pageRepo.findOne({ where: { id } });
    if (!page) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    return page;
  }

  async update(id: string, dto: UpdatePageDto): Promise<Page> {
    const page = await this.findOne(id);

    if (dto.slug && dto.slug !== page.slug) {
      const collision = await this.pageRepo.findOne({ where: { slug: dto.slug } });
      if (collision) {
        throw new UnprocessableEntityException(`Slug '${dto.slug}' is already taken`);
      }
      page.slug = dto.slug;
    }

    if (dto.title !== undefined) page.title = dto.title;
    if (dto.content !== undefined) page.content = dto.content;
    if (dto.status !== undefined) page.status = dto.status;
    if (dto.parent_id !== undefined) page.parentId = dto.parent_id ?? null;
    if (dto.featured_image_id !== undefined) page.featuredImageId = dto.featured_image_id ?? null;

    return this.pageRepo.save(page);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.pageRepo.delete(id);
  }
}
