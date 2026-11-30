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
import type { InstitutionMemberItem } from '@repo/api';

import { Roles } from '../../../shared/tenancy/roles.decorator';
import { RolesGuard } from '../../../shared/tenancy/roles.guard';
import { TenantContext } from '../../../shared/tenancy/tenant-context.decorator';
import type { TenantContext as TenantContextValue } from '../../../shared/tenancy/tenant-context';
import { TenantGuard } from '../../../shared/tenancy/tenant.guard';
import { MembershipsService } from '../application/memberships.service';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { UpdateMembershipRoleDto } from './dto/update-membership-role.dto';

@Controller('memberships')
@UseGuards(TenantGuard, RolesGuard)
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get()
  list(
    @TenantContext() tenant: TenantContextValue,
  ): Promise<InstitutionMemberItem[]> {
    return this.membershipsService.list(tenant);
  }

  @Post()
  @Roles('MANAGER')
  add(
    @TenantContext() tenant: TenantContextValue,
    @Body() dto: CreateMembershipDto,
  ): Promise<InstitutionMemberItem> {
    return this.membershipsService.add(tenant, dto);
  }

  @Patch(':id')
  @Roles('MANAGER')
  updateRole(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') membershipId: string,
    @Body() dto: UpdateMembershipRoleDto,
  ): Promise<InstitutionMemberItem> {
    return this.membershipsService.updateRole(tenant, membershipId, dto);
  }

  @Delete(':id')
  @Roles('MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @TenantContext() tenant: TenantContextValue,
    @Param('id') membershipId: string,
  ): Promise<void> {
    return this.membershipsService.remove(tenant, membershipId);
  }
}
