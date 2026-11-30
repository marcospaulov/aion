import { ATTENDANCE_STATUSES, type AttendanceStatus } from '@repo/api';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class UpsertAttendanceRecordItemDto {
  @IsString()
  @IsNotEmpty()
  studentUserId!: string;

  @IsIn(ATTENDANCE_STATUSES)
  status!: AttendanceStatus;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}

export class BulkUpsertAttendanceDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpsertAttendanceRecordItemDto)
  records!: UpsertAttendanceRecordItemDto[];
}
