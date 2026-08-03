import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleName } from '@app/common';
import { User } from '@app/users/entities/user.entity';
import { IS_PUBLIC_KEY, ROLES_KEY } from '../constants';

// Passes if no @Roles() metadata is set on the route (opt-in), the route
// is @Public(), or the authenticated user holds at least one listed role.
@Injectable()
export class RolesGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<RoleName[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const { user }: { user: User } = context.switchToHttp().getRequest();
    if (!user?.roles) return false;

    const userRoleNames = user.roles.map((r) => r.name);
    return requiredRoles.some((role) => userRoleNames.includes(role));
  }
}
