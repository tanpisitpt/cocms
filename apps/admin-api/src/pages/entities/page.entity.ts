import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';

export enum PageStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

@Entity('pages')
export class Page extends BaseEntity {
  @Column({ length: 500 })
  title!: string;

  @Column({ type: 'text', default: '' })
  content!: string;

  @Index({ unique: true })
  @Column({ length: 500, unique: true })
  slug!: string;

  @Index()
  @Column({ type: 'enum', enum: PageStatus, default: PageStatus.DRAFT })
  status!: PageStatus;

  @Index()
  @Column({ name: 'author_id' })
  authorId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @Index()
  @Column({ name: 'parent_id', type: 'uuid', nullable: true })
  parentId!: string | null;

  @ManyToOne(() => Page, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parent_id' })
  parent!: Page | null;

  @Column({ name: 'featured_image_id', type: 'uuid', nullable: true })
  featuredImageId!: string | null;
}
