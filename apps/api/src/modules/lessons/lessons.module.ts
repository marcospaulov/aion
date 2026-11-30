import { Module } from '@nestjs/common';

import { ClassesModule } from '../classes/classes.module';
import { LessonsController } from './lessons.controller';
import {
  DrizzleLessonsRepository,
  LESSONS_REPOSITORY,
} from './lessons.repository';
import { LessonsService } from './lessons.service';

@Module({
  imports: [ClassesModule],
  controllers: [LessonsController],
  providers: [
    LessonsService,
    {
      provide: LESSONS_REPOSITORY,
      useClass: DrizzleLessonsRepository,
    },
  ],
  exports: [LessonsService, LESSONS_REPOSITORY],
})
export class LessonsModule {}
