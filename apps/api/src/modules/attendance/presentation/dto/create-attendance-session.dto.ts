import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateAttendanceSessionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  sessionDate!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lessonId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
