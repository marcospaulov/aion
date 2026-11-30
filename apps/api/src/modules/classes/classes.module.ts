import { Module } from '@nestjs/common';

import { CoursesModule } from '../courses/courses.module';
import { ClassesService } from './application/classes.service';
import { CLASSES_REPOSITORY } from './domain/classes.repository.port';
import { DrizzleClassesRepository } from './infrastructure/drizzle-classes.repository';
import { ClassesController } from './presentation/classes.controller';

@Module({
  imports: [CoursesModule],
  controllers: [ClassesController],
  providers: [
    ClassesService,
    {
      provide: CLASSES_REPOSITORY,
      useClass: DrizzleClassesRepository,
    },
  ],
  exports: [ClassesService, CLASSES_REPOSITORY],
})
export class ClassesModule {}
