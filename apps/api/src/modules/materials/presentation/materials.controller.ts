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
import type { MaterialSummary } from '@repo/api';

import { Roles } from '../../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../../shared/tenancy/roles.guard';
import { TenantContext } from '../../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../../shared/tenancy/tenant.guard';
import { MaterialsService } from '../application/materials.service';
import { CreateMaterialDto } from './dto/create-material.dto';
import { ReorderMaterialsDto } from './dto/reorder-materials.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';

@Controller()
@UseGuards(TenantGuard, RolesGuard)
export class MaterialsController {
  constructor(private readonly materialsService: MaterialsService) {}

  @Get('lessons/:lessonId/materials')
  listByLesson(
    @TenantContext() tenant: TenantContextValue,
    @Param('lessonId') lessonId: string,
  ): Promise<MaterialSummary[]> {
    return this.materialsService.listByLesson(tenant, lessonId);
  }

  @Post('lessons/:lessonId/materials')
  @Roles('MANAGER', 'TEACHER')
  create(
    @TenantContext() tenant: TenantContextValue,
    @Param('lessonId') lessonId: string,
    @Body() dto: CreateMaterialDto,
  ): Promise<MaterialSummary> {
    return this.materialsService.create(tenant, lessonId, dto);
  }

  @Patch('lessons/:lessonId/materials/reorder')
  @Roles('MANAGER', 'TEACHER')
  reorder(
    @TenantContext() tenant: TenantContextValue,
    @Param('lessonId') lessonId: string,
    @Body() dto: ReorderMaterialsDto,
  ): Promise<MaterialSummary[]> {
    return this.materialsService.reorder(tenant, lessonId, dto.materialIds);
  }

  @Get('materials/:id')
  findOne(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') materialId: string,
  ): Promise<MaterialSummary> {
    return this.materialsService.findById(tenant, materialId);
  }

  @Patch('materials/:id')
  @Roles('MANAGER', 'TEACHER')
  update(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') materialId: string,
    @Body() dto: UpdateMaterialDto,
  ): Promise<MaterialSummary> {
    return this.materialsService.update(tenant, materialId, dto);
  }

  @Delete('materials/:id')
  @Roles('MANAGER', 'TEACHER')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') materialId: string,
  ): Promise<void> {
    return this.materialsService.remove(tenant, materialId);
  }
}
