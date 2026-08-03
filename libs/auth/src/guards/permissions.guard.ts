import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionName } from '@app/common';
import { User } from '@app/users/entities/user.entity';
import { IS_PUBLIC_KEY, PERMISSIONS_KEY } from '../constants';

// Passes if no @Permissions() metadata is set (opt-in), the route is
// @Public(), or the user's roles collectively grant EVERY listed
// permission. Permissions are resolved through the user's roles, since
// permissions live on Role, not directly on User.
@Injectable()
export class PermissionsGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionName[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const { user }: { user: User } = context.switchToHttp().getRequest();
    if (!user?.roles) return false;

    const grantedPermissions = new Set(
      user.roles.flatMap((role) => role.permissions?.map((p) => p.name) ?? []),
    );
    return requiredPermissions.every((perm) => grantedPermissions.has(perm));
  }
}
