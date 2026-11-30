import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { LessonSummary } from '@repo/api';

import { Roles } from '../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../shared/tenancy/roles.guard';
import { TenantContext } from '../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../shared/tenancy/tenant.guard';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { ReorderLessonsDto } from './dto/reorder-lessons.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { LessonsService } from './lessons.service';

@Controller()
@UseGuards(TenantGuard, RolesGuard)
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get('classes/:classId/lessons')
  listByClass(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
  ): Promise<LessonSummary[]> {
    return this.lessonsService.listByClass(tenant, classId);
  }

  @Post('classes/:classId/lessons')
  @Roles('MANAGER', 'TEACHER')
  create(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
    @Body() dto: CreateLessonDto,
  ): Promise<LessonSummary> {
    return this.lessonsService.create(tenant, classId, dto);
  }

  @Patch('classes/:classId/lessons/reorder')
  @Roles('MANAGER', 'TEACHER')
  reorder(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
    @Body() dto: ReorderLessonsDto,
  ): Promise<LessonSummary[]> {
    return this.lessonsService.reorder(tenant, classId, dto.lessonIds);
  }

  @Get('lessons/:id')
  findOne(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') lessonId: string,
  ): Promise<LessonSummary> {
    return this.lessonsService.findById(tenant, lessonId);
  }

  @Patch('lessons/:id')
  @Roles('MANAGER', 'TEACHER')
  update(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') lessonId: string,
    @Body() dto: UpdateLessonDto,
  ): Promise<LessonSummary> {
    return this.lessonsService.update(tenant, lessonId, dto);
  }

  @Delete('lessons/:id')
  @Roles('MANAGER', 'TEACHER')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') lessonId: string,
  ): Promise<void> {
    return this.lessonsService.remove(tenant, lessonId);
  }
}
