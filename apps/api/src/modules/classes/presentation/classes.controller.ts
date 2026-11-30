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
import type { ClassSummary } from '@repo/api';

import { Roles } from '../../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../../shared/tenancy/roles.guard';
import { TenantContext } from '../../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../../shared/tenancy/tenant.guard';
import { ClassesService } from '../application/classes.service';
import { CreateClassDto } from './dto/create-class.dto';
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
}
