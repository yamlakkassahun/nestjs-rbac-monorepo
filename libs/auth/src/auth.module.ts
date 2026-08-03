import { DynamicModule, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '@app/users';
import { AUTH_MODULE_OPTIONS } from './constants';
import {
  AuthModuleAsyncOptions,
  AuthModuleOptions,
} from './interfaces/auth-module-options.interface';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { RolesGuard } from './guards/roles.guard';
import { PermissionsGuard } from './guards/permissions.guard';

// Dynamic module, mirroring the pattern used by @nestjs/typeorm and
// @nestjs/jwt: forRoot() for static options, forRootAsync() to pull
// secrets/expiry from ConfigService (or any other provider) at runtime.
@Module({})
export class AuthModule {
  static forRoot(options: AuthModuleOptions): DynamicModule {
    return this.build([
      { provide: AUTH_MODULE_OPTIONS, useValue: options },
    ]);
  }

  static forRootAsync(options: AuthModuleAsyncOptions): DynamicModule {
    return this.build(
      [
        {
          provide: AUTH_MODULE_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject || [],
        },
      ],
      options.imports || [],
    );
  }

  private static build(
    optionsProviders: any[],
    extraImports: DynamicModule['imports'] = [],
  ): DynamicModule {
    return {
      module: AuthModule,
      imports: [
        ...extraImports,
        UsersModule,
        PassportModule,
        // JwtModule itself doesn't need the secret at registration time
        // here — AuthService and the strategies pull it per-call/per-strategy
        // from AUTH_MODULE_OPTIONS so both access and refresh secrets can
        // coexist under one JwtService.
        JwtModule.register({}),
      ],
      providers: [
        ...optionsProviders,
        AuthService,
        JwtStrategy,
        JwtRefreshStrategy,
        LocalStrategy,
        RolesGuard,
        PermissionsGuard,
      ],
      controllers: [AuthController],
      exports: [AuthService, AUTH_MODULE_OPTIONS],
      global: true,
    };
  }
}
