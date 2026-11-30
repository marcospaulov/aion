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
  Query,
  UseGuards,
} from '@nestjs/common';
import type {
  ClassEnrollmentItem,
  ClassSummary,
  ClassTeacherItem,
} from '@repo/api';

import { Roles } from '../../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../../shared/tenancy/roles.guard';
import { TenantContext } from '../../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../../shared/tenancy/tenant.guard';
import { ClassesService } from '../application/classes.service';
import { AssignTeacherDto } from './dto/assign-teacher.dto';
import { CreateClassDto } from './dto/create-class.dto';
import { EnrollStudentDto } from './dto/enroll-student.dto';
import { UpdateClassDto } from './dto/update-class.dto';

@Controller('classes')
@UseGuards(TenantGuard, RolesGuard)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  list(
    @TenantContext() tenant: TenantContextValue,
    @Query('courseId') courseId?: string,
  ): Promise<ClassSummary[]> {
    return this.classesService.list(tenant, courseId);
  }

  @Get(':id')
  findOne(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
  ): Promise<ClassSummary> {
    return this.classesService.findById(tenant, classId);
  }

  @Post()
  @Roles('MANAGER')
  create(
    @TenantContext() tenant: TenantContextValue,
    @Body() dto: CreateClassDto,
  ): Promise<ClassSummary> {
    return this.classesService.create(tenant, dto);
  }

  @Patch(':id')
  @Roles('MANAGER')
  update(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
    @Body() dto: UpdateClassDto,
  ): Promise<ClassSummary> {
    return this.classesService.update(tenant, classId, dto);
  }

  @Delete(':id')
  @Roles('MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
  ): Promise<void> {
    return this.classesService.remove(tenant, classId);
  }

  @Get(':id/teachers')
  @Roles('MANAGER')
  listTeachers(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
  ): Promise<ClassTeacherItem[]> {
    return this.classesService.listTeachers(tenant, classId);
  }

  @Post(':id/teachers')
  @Roles('MANAGER')
  assignTeacher(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
    @Body() dto: AssignTeacherDto,
  ): Promise<ClassTeacherItem> {
    return this.classesService.assignTeacher(tenant, classId, dto.userId);
  }

  @Delete(':id/teachers/:userId')
  @Roles('MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeTeacher(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
    @Param('userId') userId: string,
  ): Promise<void> {
    return this.classesService.removeTeacher(tenant, classId, userId);
  }

  @Get(':id/enrollments')
  @Roles('MANAGER', 'TEACHER')
  listEnrollments(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
  ): Promise<ClassEnrollmentItem[]> {
    return this.classesService.listEnrollments(tenant, classId);
  }

  @Post(':id/enrollments')
  @Roles('MANAGER', 'TEACHER')
  enrollStudent(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
    @Body() dto: EnrollStudentDto,
  ): Promise<ClassEnrollmentItem> {
    return this.classesService.enrollStudent(tenant, classId, dto.userId);
  }

  @Delete(':id/enrollments/:userId')
  @Roles('MANAGER', 'TEACHER')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeEnrollment(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') classId: string,
    @Param('userId') userId: string,
  ): Promise<void> {
    return this.classesService.removeEnrollment(tenant, classId, userId);
  }
}
