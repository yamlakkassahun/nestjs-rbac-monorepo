import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { JobsService } from '@app/jobs';
import { UsersService } from '@app/users/users.service';
import { User } from '@app/users/entities/user.entity';
import { CreateUserDto } from '@app/users/dto/create-user.dto';
import { AUTH_MODULE_OPTIONS } from './constants';
import { AuthModuleOptions } from './interfaces/auth-module-options.interface';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_MODULE_OPTIONS) private readonly options: AuthModuleOptions,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly jobsService: JobsService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive) return null;
    const valid = await user.validatePassword(password);
    return valid ? user : null;
  }

  async register(dto: CreateUserDto) {
    const user = await this.usersService.create(dto);
    await this.jobsService.enqueueWelcomeEmail({
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
    });
    return this.issueTokens(user);
  }

  async login(user: User) {
    return this.issueTokens(user);
  }

  async refresh(user: User) {
    return this.issueTokens(user);
  }

  async logout(userId: string) {
    await this.usersService.setCurrentRefreshTokenHash(userId, null);
  }

  private async issueTokens(user: User) {
    const payload: JwtPayload = { sub: user.id, email: user.email };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.options.jwtSecret,
      expiresIn: this.options.jwtExpiresIn,
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.options.refreshSecret,
      expiresIn: this.options.refreshExpiresIn,
    });

    // Store only a hash of the refresh token, never the token itself —
    // mirrors how passwords are handled.
    const hashed = await bcrypt.hash(refreshToken, 12);
    await this.usersService.setCurrentRefreshTokenHash(user.id, hashed);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: user.roles?.map((r) => r.name) ?? [],
      },
    };
  }
}
