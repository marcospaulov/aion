import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class UpsertGradeItemDto {
  @IsString()
  @IsNotEmpty()
  studentUserId!: string;

  @IsNumber()
  @Min(0)
  score!: number;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(2000)
  feedback?: string | null;
}

export class BulkUpsertGradesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpsertGradeItemDto)
  grades!: UpsertGradeItemDto[];
}
