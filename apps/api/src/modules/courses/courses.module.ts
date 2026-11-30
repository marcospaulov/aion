import { Module } from '@nestjs/common';

import { CoursesController } from './courses.controller';
import {
  COURSES_REPOSITORY,
  DrizzleCoursesRepository,
} from './courses.repository';
import { CoursesService } from './courses.service';

@Module({
  controllers: [CoursesController],
  providers: [
    CoursesService,
    {
      provide: COURSES_REPOSITORY,
      useClass: DrizzleCoursesRepository,
    },
  ],
  exports: [CoursesService, COURSES_REPOSITORY],
})
export class CoursesModule {}
