import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { unlink } from 'fs/promises';
import { MediaFile } from './entities/media-file.entity';
import { Post } from '../posts/entities/post.entity';
import { Page } from '../pages/entities/page.entity';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../users/entities/user.entity';

export interface ListMediaQuery {
  page?: number;
  limit?: number;
  mimeType?: string;
}

export interface ListMediaResponse {
  data: MediaFile[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(MediaFile) private readonly mediaRepo: Repository<MediaFile>,
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
    @InjectRepository(Page) private readonly pageRepo: Repository<Page>,
  ) {}

  async upload(file: Express.Multer.File, uploadedById: string): Promise<MediaFile> {
    const entity = this.mediaRepo.create({
      name: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      storagePath: file.path,
      uploadedById,
    });
    return this.mediaRepo.save(entity);
  }

  async findAll(query: ListMediaQuery): Promise<ListMediaResponse> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const where: Partial<MediaFile> = {};
    if (query.mimeType) where.mimeType = query.mimeType;

    const [data, total] = await this.mediaRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<MediaFile> {
    const file = await this.mediaRepo.findOne({ where: { id } });
    if (!file) throw new NotFoundException(`Media file ${id} not found`);
    return file;
  }

  async remove(id: string, user: JwtPayload): Promise<{ warnings: string[] }> {
    const file = await this.findOne(id);

    if (user.role === UserRole.AUTHOR && file.uploadedById !== user.sub) {
      throw new ForbiddenException('You can only delete your own files');
    }

    const usedByPosts = await this.postRepo.find({ where: { featuredImageId: id } });
    const usedByPages = await this.pageRepo.find({ where: { featuredImageId: id } });

    const warnings: string[] = [
      ...usedByPosts.map((p) => `Post: "${p.title}"`),
      ...usedByPages.map((p) => `Page: "${p.title}"`),
    ];

    if (usedByPosts.length > 0) {
      await this.postRepo.update({ featuredImageId: id }, { featuredImageId: null });
    }
    if (usedByPages.length > 0) {
      await this.pageRepo.update({ featuredImageId: id }, { featuredImageId: null });
    }

    await this.mediaRepo.delete(id);

    try {
      await unlink(file.storagePath);
    } catch {
      // file already gone from disk — not an error
    }

    return { warnings };
  }
}
