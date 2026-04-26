import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';

@Entity('tags')
export class Tag extends BaseEntity {
  @Column({ length: 255 })
  name!: string;

  @Index({ unique: true })
  @Column({ length: 255, unique: true })
  slug!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;
}
