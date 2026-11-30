import { INSTITUTION_ROLES, type InstitutionRole } from '@repo/api';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMembershipDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  fullName?: string;

  @IsIn(INSTITUTION_ROLES)
  role!: InstitutionRole;
}
