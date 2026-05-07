import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
} from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Category } from '../../categories/entities/category.entity';
import { Tag } from '../../tags/entities/tag.entity';

export enum PostStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
  SCHEDULED = 'scheduled',
}

@Entity('posts')
export class Post extends BaseEntity {
  @Column({ length: 500 })
  title!: string;

  @Column({ type: 'text', default: '' })
  content!: string;

  @Index({ unique: true })
  @Column({ length: 500, unique: true })
  slug!: string;

  @Index()
  @Column({ type: 'enum', enum: PostStatus, default: PostStatus.DRAFT })
  status!: PostStatus;

  @Index()
  @Column({ name: 'author_id' })
  authorId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @Column({ name: 'featured_image_id', type: 'uuid', nullable: true })
  featuredImageId!: string | null;

  @Index()
  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt!: Date | null;

  @Index()
  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt!: Date | null;

  @ManyToMany(() => Category)
  @JoinTable({
    name: 'post_categories',
    joinColumn: { name: 'post_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  categories!: Category[];

  @ManyToMany(() => Tag)
  @JoinTable({
    name: 'post_tags',
    joinColumn: { name: 'post_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  tags!: Tag[];

  @BeforeInsert()
  @BeforeUpdate()
  validateScheduled() {
    if (this.status === PostStatus.SCHEDULED && !this.scheduledAt) {
      throw new BadRequestException("scheduled_at is required when status is 'scheduled'");
    }
    if (
      this.status === PostStatus.SCHEDULED &&
      this.scheduledAt &&
      this.scheduledAt <= new Date()
    ) {
      throw new BadRequestException("scheduled_at must be in the future when status is 'scheduled'");
    }
  }
}
