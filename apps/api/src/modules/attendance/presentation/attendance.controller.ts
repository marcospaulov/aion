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
  AttendanceRecordSummary,
  AttendanceSessionSummary,
  StudentClassAttendanceSummary,
} from '@repo/api';

import { Roles } from '../../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../../shared/tenancy/roles.guard';
import { TenantContext } from '../../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../../shared/tenancy/tenant.guard';
import { AttendanceService } from '../application/attendance.service';
import { BulkUpsertAttendanceDto } from './dto/bulk-upsert-attendance.dto';
import { CreateAttendanceSessionDto } from './dto/create-attendance-session.dto';
import { UpdateAttendanceSessionDto } from './dto/update-attendance-session.dto';

@Controller()
@UseGuards(TenantGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('classes/:classId/attendance-sessions')
  listSessions(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
  ): Promise<AttendanceSessionSummary[]> {
    return this.attendanceService.listSessionsByClass(tenant, classId);
  }

  @Post('classes/:classId/attendance-sessions')
  @Roles('MANAGER', 'TEACHER')
  createSession(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
    @Body() dto: CreateAttendanceSessionDto,
  ): Promise<AttendanceSessionSummary> {
    return this.attendanceService.createSession(tenant, classId, dto);
  }

  @Patch('attendance-sessions/:id')
  @Roles('MANAGER', 'TEACHER')
  updateSession(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') sessionId: string,
    @Body() dto: UpdateAttendanceSessionDto,
  ): Promise<AttendanceSessionSummary> {
    return this.attendanceService.updateSession(tenant, sessionId, dto);
  }

  @Delete('attendance-sessions/:id')
  @Roles('MANAGER', 'TEACHER')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeSession(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') sessionId: string,
  ): Promise<void> {
    return this.attendanceService.removeSession(tenant, sessionId);
  }

  @Get('attendance-sessions/:id/records')
  @Roles('MANAGER', 'TEACHER')
  listRecordsBySession(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') sessionId: string,
  ): Promise<AttendanceRecordSummary[]> {
    return this.attendanceService.listRecordsBySession(tenant, sessionId);
  }

  @Put('attendance-sessions/:id/records')
  @Roles('MANAGER', 'TEACHER')
  upsertRecordsForSession(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') sessionId: string,
    @Body() dto: BulkUpsertAttendanceDto,
  ): Promise<AttendanceRecordSummary[]> {
    return this.attendanceService.upsertRecordsForSession(
      tenant,
      sessionId,
      dto,
    );
  }

  @Get('classes/:classId/attendance/me')
  @Roles('STUDENT')
  getMyClassAttendance(
    @TenantContext() tenant: TenantContextValue,
    @Param('classId') classId: string,
  ): Promise<StudentClassAttendanceSummary> {
    return this.attendanceService.getMyClassAttendance(tenant, classId);
  }
}
