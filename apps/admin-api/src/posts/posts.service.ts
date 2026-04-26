import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In } from 'typeorm';
import slugify from 'slugify';
import { Post, PostStatus } from './entities/post.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { Category } from '../categories/entities/category.entity';
import { Tag } from '../tags/entities/tag.entity';
import { UserRole } from '../users/entities/user.entity';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

export interface PostListMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PostListResult {
  data: Post[];
  meta: PostListMeta;
}

interface ListFilters {
  status?: PostStatus;
  author_id?: string;
  category_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Tag)
    private readonly tagRepo: Repository<Tag>,
  ) {}

  async create(dto: CreatePostDto, authorId: string): Promise<Post> {
    const slug = dto.slug ?? slugify(dto.title, { lower: true, strict: true });

    const existing = await this.postRepo.findOne({ where: { slug } });
    if (existing) {
      throw new UnprocessableEntityException(`Slug '${slug}' is already taken`);
    }

    const categories = dto.category_ids?.length
      ? await this.categoryRepo.findBy({ id: In(dto.category_ids) })
      : [];
    const tags = dto.tag_ids?.length
      ? await this.tagRepo.findBy({ id: In(dto.tag_ids) })
      : [];

    const post = this.postRepo.create({
      title: dto.title,
      content: dto.content ?? '',
      slug,
      status: dto.status ?? PostStatus.DRAFT,
      authorId,
      featuredImageId: dto.featured_image_id ?? null,
      scheduledAt: dto.scheduled_at ? new Date(dto.scheduled_at) : null,
      categories,
      tags,
    });
    return this.postRepo.save(post);
  }

  async findAll(filters: ListFilters, currentUser?: JwtPayload): Promise<PostListResult> {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (currentUser?.role === UserRole.AUTHOR) {
      where['authorId'] = currentUser.sub;
    } else if (filters.author_id) {
      where['authorId'] = filters.author_id;
    }

    if (filters.status) {
      where['status'] = filters.status;
    }

    if (filters.search) {
      where['title'] = ILike(`%${filters.search}%`);
    }

    const [data, total] = await this.postRepo.findAndCount({
      where,
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
      relations: ['author', 'categories', 'tags'],
    });

    return {
      data,
      meta: { total, page, limit, total_pages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string, currentUser?: JwtPayload): Promise<Post> {
    const post = await this.postRepo.findOne({
      where: { id },
      relations: ['author', 'categories', 'tags'],
    });
    if (!post) {
      throw new NotFoundException(`Post ${id} not found`);
    }
    if (currentUser?.role === UserRole.AUTHOR && post.authorId !== currentUser.sub) {
      throw new NotFoundException(`Post ${id} not found`);
    }
    return post;
  }

  async update(id: string, dto: UpdatePostDto, currentUser?: JwtPayload): Promise<Post> {
    const post = await this.postRepo.findOne({ where: { id } });
    if (!post) {
      throw new NotFoundException(`Post ${id} not found`);
    }
    if (currentUser?.role === UserRole.AUTHOR && post.authorId !== currentUser.sub) {
      throw new ForbiddenException('You cannot edit this post');
    }

    if (dto.slug && dto.slug !== post.slug) {
      const collision = await this.postRepo.findOne({ where: { slug: dto.slug } });
      if (collision) {
        throw new UnprocessableEntityException(`Slug '${dto.slug}' is already taken`);
      }
    }

    if (dto.category_ids !== undefined) {
      post.categories = dto.category_ids.length
        ? await this.categoryRepo.findBy({ id: In(dto.category_ids) })
        : [];
    }
    if (dto.tag_ids !== undefined) {
      post.tags = dto.tag_ids.length
        ? await this.tagRepo.findBy({ id: In(dto.tag_ids) })
        : [];
    }

    if (dto.title !== undefined) post.title = dto.title;
    if (dto.content !== undefined) post.content = dto.content;
    if (dto.slug !== undefined) post.slug = dto.slug;
    if (dto.status !== undefined) post.status = dto.status;
    if (dto.featured_image_id !== undefined) post.featuredImageId = dto.featured_image_id;
    if (dto.scheduled_at !== undefined) post.scheduledAt = dto.scheduled_at ? new Date(dto.scheduled_at) : null;

    return this.postRepo.save(post);
  }

  async remove(id: string, currentUser?: JwtPayload): Promise<void> {
    const post = await this.postRepo.findOne({ where: { id } });
    if (!post) {
      throw new NotFoundException(`Post ${id} not found`);
    }
    if (currentUser?.role === UserRole.AUTHOR && post.authorId !== currentUser.sub) {
      throw new ForbiddenException('You cannot delete this post');
    }
    await this.postRepo.delete(id);
  }
}
