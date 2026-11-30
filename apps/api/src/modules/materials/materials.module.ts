import { Module } from '@nestjs/common';

import { ClassesModule } from '../classes/classes.module';
import { LessonsModule } from '../lessons/lessons.module';
import { MaterialsService } from './application/materials.service';
import { MATERIALS_REPOSITORY } from './domain/materials.repository.port';
import { DrizzleMaterialsRepository } from './infrastructure/drizzle-materials.repository';
import { MaterialsController } from './presentation/materials.controller';

@Module({
  imports: [ClassesModule, LessonsModule],
  controllers: [MaterialsController],
  providers: [
    MaterialsService,
    {
      provide: MATERIALS_REPOSITORY,
      useClass: DrizzleMaterialsRepository,
    },
  ],
  exports: [MaterialsService, MATERIALS_REPOSITORY],
})
export class MaterialsModule {}
