import { INSTITUTION_ROLES, type InstitutionRole } from '@repo/api';
import { IsIn } from 'class-validator';

export class UpdateMembershipRoleDto {
  @IsIn(INSTITUTION_ROLES)
  role!: InstitutionRole;
}
