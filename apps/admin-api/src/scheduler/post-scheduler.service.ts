import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';
import { Post, PostStatus } from '../posts/entities/post.entity';

@Injectable()
export class PostSchedulerService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
  ) {}

  @Cron('* * * * *')
  async publishScheduledPosts() {
    const now = new Date();
    const posts = await this.postRepo.find({
      where: {
        status: PostStatus.SCHEDULED,
        scheduledAt: LessThanOrEqual(now),
      },
    });

    if (posts.length === 0) return;

    await Promise.all(
      posts.map((post) => {
        post.status = PostStatus.PUBLISHED;
        post.publishedAt = now;
        return this.postRepo.save(post);
      }),
    );
  }
}
