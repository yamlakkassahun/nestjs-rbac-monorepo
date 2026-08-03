import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@app/users/entities/user.entity';
import { Role } from '@app/users/entities/role.entity';
import { Permission } from '@app/users/entities/permission.entity';

// Dynamic module: connection details come from ConfigService at runtime,
// so the same compiled module targets different databases per environment
// (local docker-compose, CI, staging, prod) without touching this file.
@Module({})
export class DatabaseModule {
  static forRootAsync(): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRootAsync({
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            type: 'mariadb',
            host: config.get<string>('DB_HOST', 'localhost'),
            port: config.get<number>('DB_PORT', 3306),
            username: config.get<string>('DB_USERNAME', 'nest'),
            password: config.get<string>('DB_PASSWORD', 'nest'),
            database: config.get<string>('DB_DATABASE', 'nest_rbac'),
            entities: [User, Role, Permission],
            // Never true in production — use migrations there instead.
            synchronize: config.get<string>('NODE_ENV') !== 'production',
            autoLoadEntities: true,
            charset: 'utf8mb4',
          }),
        }),
      ],
      exports: [TypeOrmModule],
    };
  }
}
