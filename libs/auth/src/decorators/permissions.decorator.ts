import { SetMetadata } from '@nestjs/common';
import { PermissionName } from '@app/common';
import { PERMISSIONS_KEY } from '../constants';

// Usage: @Permissions(PermissionName.USERS_CREATE)
// Passes only if the user holds ALL of the listed permissions.
export const Permissions = (...permissions: PermissionName[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
