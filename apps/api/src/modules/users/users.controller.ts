import { Controller, Get } from '@nestjs/common';
import type { CurrentUserProfileResponse } from '@repo/api';

import type { AuthenticatedClerkUser } from '../../shared/auth/auth.types';
import { CurrentUser } from '../../shared/auth/current-user.decorator';
import { UsersService } from './users.service';

@Controller('me')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  getProfile(
    @CurrentUser() authUser: AuthenticatedClerkUser,
  ): Promise<CurrentUserProfileResponse> {
    return this.usersService.getProfileWithMemberships(authUser);
  }
}
