import { SetMetadata } from '@nestjs/common';
import { RoleName } from '@app/common';
import { ROLES_KEY } from '../constants';

// Usage: @Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
// Passes if the user holds ANY of the listed roles.
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);
