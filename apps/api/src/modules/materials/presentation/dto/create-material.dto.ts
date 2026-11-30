import { MATERIAL_TYPES, type MaterialType } from '@repo/api';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMaterialDto {
  @IsIn(MATERIAL_TYPES)
  type!: MaterialType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000)
  contentMarkdown?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  externalUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  youtubeUrl?: string;
}
