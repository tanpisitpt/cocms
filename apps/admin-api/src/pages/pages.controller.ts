import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Version,
} from '@nestjs/common';
import { IsEnum, IsOptional, IsUUID, IsNumberString } from 'class-validator';
import { Transform } from 'class-transformer';
import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { PageStatus } from './entities/page.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '../users/entities/user.entity';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

class ListPagesQueryDto {
  @IsOptional()
  @IsEnum(PageStatus)
  status?: PageStatus;

  @IsOptional()
  @IsUUID()
  author_id?: string;

  @IsOptional()
  @IsUUID()
  parent_id?: string;

  @IsOptional()
  @IsNumberString()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  page?: number;

  @IsOptional()
  @IsNumberString()
  @Transform(({ value }: { value: string }) => parseInt(value, 10))
  limit?: number;
}

@Controller('pages')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EDITOR)
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Version('1')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePageDto, @CurrentUser() user: JwtPayload) {
    return this.pagesService.create(dto, user.sub);
  }

  @Version('1')
  @Get()
  findAll(@Query() query: ListPagesQueryDto) {
    return this.pagesService.findAll(query);
  }

  @Version('1')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.pagesService.findOne(id);
  }

  @Version('1')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePageDto) {
    return this.pagesService.update(id, dto);
  }

  @Version('1')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.pagesService.remove(id);
  }
}
