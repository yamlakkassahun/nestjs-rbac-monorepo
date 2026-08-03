import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { User } from '@app/users/entities/user.entity';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
