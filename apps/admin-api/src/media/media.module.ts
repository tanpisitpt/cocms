import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaFile } from './entities/media-file.entity';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { Post } from '../posts/entities/post.entity';
import { Page } from '../pages/entities/page.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MediaFile, Post, Page])],
  providers: [MediaService],
  controllers: [MediaController],
  exports: [MediaService],
})
export class MediaModule {}
