import { Module } from '@nestjs/common';

import { ClassesModule } from '../classes/classes.module';
import { LessonsModule } from '../lessons/lessons.module';
import { AttendanceService } from './application/attendance.service';
import { ATTENDANCE_REPOSITORY } from './domain/attendance.repository.port';
import { DrizzleAttendanceRepository } from './infrastructure/drizzle-attendance.repository';
import { AttendanceController } from './presentation/attendance.controller';

@Module({
  imports: [ClassesModule, LessonsModule],
  controllers: [AttendanceController],
  providers: [
    AttendanceService,
    DrizzleAttendanceRepository,
    {
      provide: ATTENDANCE_REPOSITORY,
      useExisting: DrizzleAttendanceRepository,
    },
  ],
  exports: [AttendanceService],
})
export class AttendanceModule {}
