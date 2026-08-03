import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from '@app/database';
import { AuthModule } from '@app/auth';
import { JobsModule } from '@app/jobs';
import { UsersModule } from '@app/users';
import { JwtAuthGuard } from '@app/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@app/auth/guards/roles.guard';
import { PermissionsGuard } from '@app/auth/guards/permissions.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    // Dynamic module: builds TypeORM connection config from ConfigService
    DatabaseModule.forRootAsync(),
    JobsModule.forRootAsync(),
    // Dynamic module: JWT secrets/expiry come from ConfigService, not hardcoded
    AuthModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        jwtSecret: config.get<string>('JWT_ACCESS_SECRET')!,
        jwtExpiresIn: config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
        refreshSecret: config.get<string>('JWT_REFRESH_SECRET')!,
        refreshExpiresIn: config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      }),
      inject: [ConfigService],
    }),
    UsersModule,
  ],
  providers: [
    // Global guard order matters: authenticate first, then authorize.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
