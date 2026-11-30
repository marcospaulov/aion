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
import type { CourseSummary } from '@repo/api';

import { Roles } from '../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../shared/tenancy/roles.guard';
import { TenantContext } from '../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../shared/tenancy/tenant.guard';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Controller('courses')
@UseGuards(TenantGuard, RolesGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @Roles('MANAGER', 'TEACHER')
  list(@TenantContext() tenant: TenantContextValue): Promise<CourseSummary[]> {
    return this.coursesService.list(tenant);
  }

  @Get(':id')
  @Roles('MANAGER', 'TEACHER')
  findOne(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') courseId: string,
  ): Promise<CourseSummary> {
    return this.coursesService.findById(tenant, courseId);
  }

  @Post()
  @Roles('MANAGER')
  create(
    @TenantContext() tenant: TenantContextValue,
    @Body() dto: CreateCourseDto,
  ): Promise<CourseSummary> {
    return this.coursesService.create(tenant, dto);
  }

  @Patch(':id')
  @Roles('MANAGER')
  update(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') courseId: string,
    @Body() dto: UpdateCourseDto,
  ): Promise<CourseSummary> {
    return this.coursesService.update(tenant, courseId, dto);
  }

  @Delete(':id')
  @Roles('MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') courseId: string,
  ): Promise<void> {
    return this.coursesService.remove(tenant, courseId);
  }
}
