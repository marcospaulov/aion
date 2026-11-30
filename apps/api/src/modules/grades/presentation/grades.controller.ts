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
  Put,
  UseGuards,
} from '@nestjs/common';
import type {
  AssessmentSummary,
  GradeRecordSummary,
  StudentClassGradesSummary,
} from '@repo/api';

import { Roles } from '../../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../../shared/tenancy/roles.guard';
import { TenantContext } from '../../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../../shared/tenancy/tenant.guard';
import { GradesService } from '../application/grades.service';
import { BulkUpsertGradesDto } from './dto/bulk-upsert-grades.dto';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { UpdateAssessmentDto } from './dto/update-assessment.dto';

@Controller()
@UseGuards(TenantGuard, RolesGuard)
export class GradesController {
  constructor(private readonly gradesService: GradesService) {}

  @Get('classes/:classId/assessments')
  listAssessments(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
  ): Promise<AssessmentSummary[]> {
    return this.gradesService.listAssessmentsByClass(tenant, classId);
  }

  @Post('classes/:classId/assessments')
  @Roles('MANAGER', 'TEACHER')
  createAssessment(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
    @Body() dto: CreateAssessmentDto,
  ): Promise<AssessmentSummary> {
    return this.gradesService.createAssessment(tenant, classId, dto);
  }

  @Patch('assessments/:id')
  @Roles('MANAGER', 'TEACHER')
  updateAssessment(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') assessmentId: string,
    @Body() dto: UpdateAssessmentDto,
  ): Promise<AssessmentSummary> {
    return this.gradesService.updateAssessment(tenant, assessmentId, dto);
  }

  @Delete('assessments/:id')
  @Roles('MANAGER', 'TEACHER')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeAssessment(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') assessmentId: string,
  ): Promise<void> {
    return this.gradesService.removeAssessment(tenant, assessmentId);
  }

  @Get('assessments/:id/grades')
  @Roles('MANAGER', 'TEACHER')
  listGradesByAssessment(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') assessmentId: string,
  ): Promise<GradeRecordSummary[]> {
    return this.gradesService.listGradesByAssessment(tenant, assessmentId);
  }

  @Put('assessments/:id/grades')
  @Roles('MANAGER', 'TEACHER')
  upsertGradesForAssessment(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') assessmentId: string,
    @Body() dto: BulkUpsertGradesDto,
  ): Promise<GradeRecordSummary[]> {
    return this.gradesService.upsertGradesForAssessment(
      tenant,
      assessmentId,
      dto,
    );
  }

  @Get('classes/:classId/grades/me')
  @Roles('STUDENT')
  getMyClassGrades(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
  ): Promise<StudentClassGradesSummary> {
    return this.gradesService.getMyClassGrades(tenant, classId);
  }
}
