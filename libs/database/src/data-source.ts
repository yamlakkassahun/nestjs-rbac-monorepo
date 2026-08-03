import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { config as loadEnv } from 'dotenv';
import { User } from '@app/users/entities/user.entity';
import { Role } from '@app/users/entities/role.entity';
import { Permission } from '@app/users/entities/permission.entity';

loadEnv();

// Standalone DataSource used only by the TypeORM CLI for migrations —
// kept separate from the runtime DatabaseModule, which builds its config
// through ConfigService/NestJS DI instead.
export default new DataSource({
  type: 'mariadb',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USERNAME || 'nest',
  password: process.env.DB_PASSWORD || 'nest',
  database: process.env.DB_DATABASE || 'nest_rbac',
  entities: [User, Role, Permission],
  migrations: ['libs/database/src/migrations/*.ts'],
  synchronize: false,
});
