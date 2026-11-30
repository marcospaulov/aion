import { Module } from '@nestjs/common';

import { ClassesModule } from '../classes/classes.module';
import { GradesService } from './application/grades.service';
import { GRADES_REPOSITORY } from './domain/grades.repository.port';
import { DrizzleGradesRepository } from './infrastructure/drizzle-grades.repository';
import { GradesController } from './presentation/grades.controller';

@Module({
  imports: [ClassesModule],
  controllers: [GradesController],
  providers: [
    GradesService,
    DrizzleGradesRepository,
    {
      provide: GRADES_REPOSITORY,
      useExisting: DrizzleGradesRepository,
    },
  ],
  exports: [GradesService],
})
export class GradesModule {}
