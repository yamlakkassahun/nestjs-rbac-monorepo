import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import * as bcrypt from 'bcrypt';
import { UsersService } from '@app/users/users.service';
import { AUTH_MODULE_OPTIONS } from '../constants';
import { AuthModuleOptions } from '../interfaces/auth-module-options.interface';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(
    @Inject(AUTH_MODULE_OPTIONS) options: AuthModuleOptions,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: options.refreshSecret,
      passReqToCallback: true,
    });
  }

  // Refresh tokens are validated against a hash stored on the user record,
  // so a stolen-but-since-rotated token stops working immediately.
  async validate(req: Request, payload: JwtPayload) {
    const refreshToken = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    const user = await this.usersService.findById(payload.sub);

    if (!user || !user.currentHashedRefreshToken || !refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const matches = await bcrypt.compare(
      refreshToken,
      user.currentHashedRefreshToken,
    );
    if (!matches) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return user;
  }
}
