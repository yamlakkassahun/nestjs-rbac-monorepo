# Development Guide

## Adding a new library

Use the Nest CLI (requires `nest-cli.json` in the project root):

```bash
npx nest g library my-feature
```

When prompted for a path, use `libs/`. Then register the library in `nest-cli.json` (the CLI usually does this) and add path aliases to `tsconfig.json`:

```json
{
  "paths": {
    "@app/my-feature": ["libs/my-feature/src"],
    "@app/my-feature/*": ["libs/my-feature/src/*"]
  }
}
```

Export the module's public API from `libs/my-feature/src/index.ts`.

## Adding a new permission

1. **Define the enum value** in `libs/common/src/enums/permission.enum.ts`:

```typescript
export enum PermissionName {
  // ...existing
  REPORTS_READ = 'reports:read',
}
```

2. **Assign it to roles** in `libs/database/src/seeds/seed.ts`:

```typescript
{
  name: RoleName.ADMIN,
  permissionNames: [
    PermissionName.USERS_READ,
    PermissionName.REPORTS_READ,  // add here
  ],
},
```

3. **Re-run the seed:**

```bash
npm run seed
```

4. **Protect routes** with the new permission:

```typescript
@Permissions(PermissionName.REPORTS_READ)
@Get('reports')
findAll() { ... }
```

## Adding a new role

1. Add to `RoleName` enum in `libs/common/src/enums/role.enum.ts`
2. Add a role definition in `libs/database/src/seeds/seed.ts`
3. Re-run `npm run seed`

## Database migrations

In development, TypeORM `synchronize` auto-creates/updates the schema when `NODE_ENV !== 'production'`.

For production, use migrations:

```bash
# Generate a migration from entity changes
npm run migration:generate -- src/migrations/AddReportsTable

# Apply migrations
npm run migration:run

# Revert the last migration
npm run migration:revert
```

Migration files are stored in `libs/database/src/migrations/`. The CLI uses the standalone data source at `libs/database/src/data-source.ts`.

**Important:** set `NODE_ENV=production` in production so `synchronize` is disabled in `DatabaseModule`.

## Code conventions

### Imports

Use path aliases, not relative paths across libraries:

```typescript
// Good
import { RoleName } from '@app/common';
import { AuthService } from '@app/auth';

// Avoid
import { RoleName } from '../../../common/src/enums/role.enum';
```

### Authorization

- Prefer `@Permissions()` over `@Roles()` for action-level control
- Use `@Public()` explicitly on unauthenticated routes
- Use `@CurrentUser()` to access the authenticated user in handlers

### DTOs

- Place request DTOs in a `dto/` folder within the owning library
- Use `class-validator` decorators and `@ApiProperty()` for Swagger
- Global `ValidationPipe` is configured with `whitelist`, `forbidNonWhitelisted`, and `transform`

### Entities

- Use UUID primary keys
- Keep password and refresh token fields excluded from serialization (`@Exclude()`)
- Use entity lifecycle hooks for password hashing, not service-layer logic

### Dynamic modules

When creating configurable libraries, follow the `forRoot` / `forRootAsync` pattern used by `AuthModule` and `DatabaseModule`:

```typescript
@Module({})
export class MyModule {
  static forRootAsync(options: MyModuleAsyncOptions): DynamicModule {
    return {
      module: MyModule,
      imports: options.imports || [],
      providers: [
        {
          provide: MY_MODULE_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject || [],
        },
        MyService,
      ],
      exports: [MyService],
    };
  }
}
```

## Project scripts reference

```bash
npm run start:dev      # Development with hot reload
npm run start:debug     # Development with Node inspector
npm run build           # Compile to dist/
npm run start:prod      # Run compiled output
npm run lint            # ESLint
npm run format          # Prettier
npm run test            # Jest (no tests included yet)
npm run seed            # Seed database
```

## Docker development

### Rebuild after dependency changes

```bash
docker compose -f docker/docker-compose.yml up --build
```

### View logs

```bash
docker compose -f docker/docker-compose.yml logs -f api
```

### Reset database

```bash
docker compose -f docker/docker-compose.yml down -v
docker compose -f docker/docker-compose.yml up mariadb -d
npm run seed
```

The `-v` flag removes the `mariadb_data` volume, wiping all data.

## Suggested next steps

Features commonly added before shipping:

| Feature | Suggested approach |
|---------|-------------------|
| Rate limiting | `@nestjs/throttler` on auth routes |
| Email verification | Add `emailVerified` column, send token via mailer module |
| Password reset | Time-limited reset tokens in a separate table |
| Role management API | CRUD controller in `libs/users` with `@Permissions(ROLES_MANAGE)` |
| Audit logging | Interceptor writing to an `audit_logs` table |
| Tests | Jest unit tests for services/guards, e2e tests with `@nestjs/testing` |
| Refresh token family | Store token ID, detect reuse of rotated tokens |
| CORS | Enable in `main.ts` for frontend clients |
| Health checks | `@nestjs/terminus` with DB ping endpoint |

## File reference

| Path | Purpose |
|------|---------|
| `apps/api/src/main.ts` | App bootstrap, Swagger, validation pipe |
| `apps/api/src/app.module.ts` | Root module, global guards |
| `libs/auth/src/auth.module.ts` | Auth dynamic module |
| `libs/auth/src/guards/` | JWT, roles, permissions guards |
| `libs/auth/src/decorators/` | `@Public`, `@Roles`, `@Permissions`, `@CurrentUser` |
| `libs/auth/src/strategies/` | Passport strategies |
| `libs/users/src/entities/` | User, Role, Permission entities |
| `libs/users/src/users.controller.ts` | User REST endpoints |
| `libs/common/src/enums/` | RoleName, PermissionName |
| `libs/database/src/database.module.ts` | TypeORM dynamic module |
| `libs/database/src/data-source.ts` | TypeORM CLI data source |
| `libs/database/src/seeds/seed.ts` | Database seed script |
| `docker/docker-compose.yml` | Local infrastructure |
| `docker/Dockerfile` | Production container image |
