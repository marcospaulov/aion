import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import type { InstitutionSummary } from '@repo/api';

import type { AuthenticatedClerkUser } from '../../shared/auth/auth.types';
import { CurrentUser } from '../../shared/auth/current-user.decorator';
import { Roles } from '../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../shared/tenancy/roles.guard';
import { TenantContext } from '../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../shared/tenancy/tenant.guard';
import { CreateInstitutionDto } from './dto/create-institution.dto';
import { UpdateInstitutionDto } from './dto/update-institution.dto';
import { InstitutionsService } from './institutions.service';

@Controller('institutions')
export class InstitutionsController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  @Post()
  create(
    @CurrentUser() authUser: AuthenticatedClerkUser,
    @Body() dto: CreateInstitutionDto,
  ): Promise<InstitutionSummary> {
    return this.institutionsService.create(authUser, dto);
  }

  @Get('current')
  @UseGuards(TenantGuard)
  getCurrent(
    @TenantContext() tenant: TenantContextValue,
  ): Promise<InstitutionSummary> {
    return this.institutionsService.getCurrent(tenant);
  }

  @Patch('current')
  @UseGuards(TenantGuard, RolesGuard)
  @Roles('MANAGER')
  updateCurrent(
    @TenantContext() tenant: TenantContextValue,
    @Body() dto: UpdateInstitutionDto,
  ): Promise<InstitutionSummary> {
    return this.institutionsService.updateCurrent(tenant, dto);
  }
}
