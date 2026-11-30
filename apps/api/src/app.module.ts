import { Module } from '@nestjs/common';

import { ClassesModule } from './modules/classes/classes.module';
import { CoursesModule } from './modules/courses/courses.module';
import { InstitutionsModule } from './modules/institutions/institutions.module';
import { LessonsModule } from './modules/lessons/lessons.module';
import { MaterialsModule } from './modules/materials/materials.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './shared/auth/auth.module';
import { AppConfigModule } from './shared/config/config.module';
import { DatabaseModule } from './shared/database/database.module';
import { HealthController } from './shared/http/health.controller';
import { TenancyModule } from './shared/tenancy/tenancy.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    AuthModule,
    UsersModule,
    TenancyModule,
    InstitutionsModule,
    MembershipsModule,
    CoursesModule,
    ClassesModule,
    LessonsModule,
    MaterialsModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
