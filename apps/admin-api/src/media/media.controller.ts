import {
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Version,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FileUploadInterceptor } from './interceptors/file-upload.interceptor';
import { MediaService } from './media.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

@Controller('media')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.AUTHOR)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @Version('1')
  @HttpCode(201)
  @UseInterceptors(FileUploadInterceptor)
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: JwtPayload,
  ) {
    if (!file) throw new NotFoundException('No file provided');
    return this.mediaService.upload(file, user.sub);
  }

  @Get()
  @Version('1')
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('mimeType') mimeType?: string,
  ) {
    return this.mediaService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      mimeType,
    });
  }

  @Get(':id')
  @Version('1')
  findOne(@Param('id') id: string) {
    return this.mediaService.findOne(id);
  }

  @Delete(':id')
  @Version('1')
  @HttpCode(200)
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.mediaService.remove(id, user);
  }
}
