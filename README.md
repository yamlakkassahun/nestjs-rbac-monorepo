# NestJS RBAC monorepo template

> **Documentation:** See the [docs/](./docs/) folder for full project documentation — architecture, API reference, auth/RBAC details, and development guide.

A Nest CLI monorepo (one workspace, multiple `apps/` and `libs/`) with:

- **Full RBAC** — `User` ↔ `Role` ↔ `Permission` as proper many-to-many
  entities, not a hardcoded string enum on the user. Guards support both
  role checks (`@Roles(...)`, any-of) and permission checks
  (`@Permissions(...)`, all-of).
- **JWT auth** — access + refresh tokens, refresh tokens stored as a bcrypt
  hash on the user row (so refresh is revocable), Passport strategies for
  local login, JWT access, and JWT refresh.
- **Dynamic modules** — `AuthModule.forRootAsync()` and
  `DatabaseModule.forRootAsync()` pull their config from `ConfigService` at
  boot, the same pattern `@nestjs/typeorm` and `@nestjs/jwt` use.
- **TypeORM + MariaDB**, with a seed script for baseline roles/permissions
  and a super-admin user.
- **Docker Compose** — API + MariaDB + Adminer (DB UI at `:8080`).

## Layout

```
apps/api            → the HTTP entrypoint, wires the dynamic modules together
apps/job            → background job processor (BullMQ + Redis)
libs/auth            → AuthModule (dynamic), strategies, guards, decorators
libs/users           → User/Role/Permission entities, UsersModule
libs/database         → DatabaseModule (dynamic), TypeORM CLI data source, seed
libs/jobs             → JobsModule (dynamic), queue producer for the API
libs/common           → RoleName / PermissionName enums shared everywhere
```

Everything imports across libs via path aliases (`@app/auth`, `@app/users`,
`@app/database`, `@app/jobs`, `@app/common`) configured in `tsconfig.json` + `nest-cli.json`.

## Getting started

```bash
cp .env.example .env        # already done — edit secrets before real use
npm install

# start MariaDB + Redis + API + job server in Docker
docker compose -f docker/docker-compose.yml up --build

# or run the API and job server locally against dockerized MariaDB + Redis
docker compose -f docker/docker-compose.yml up mariadb redis -d
npm run start:dev       # API
npm run start:job:dev   # job server (separate terminal)
```

First run needs the roles/permissions/admin seeded:

```bash
npm run seed
```

This creates `super_admin`, `admin`, `manager`, `user` roles, all
permissions, and a super-admin user from `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` in `.env`.

API is at `http://localhost:3000/api`, Swagger docs at
`http://localhost:3000/api/docs`, Adminer at `http://localhost:8080`.

## How the auth pieces fit together

1. `POST /api/auth/register` or `/auth/login` returns an `accessToken`
   (short-lived) and `refreshToken` (long-lived).
2. Send the access token as `Authorization: Bearer <token>` on everything
   else. `JwtAuthGuard` is registered globally in `app.module.ts`, so every
   route requires it unless marked `@Public()`.
3. `RolesGuard` and `PermissionsGuard` are also global but no-op unless a
   route carries `@Roles(...)` or `@Permissions(...)` metadata — so you
   opt in per-route, not per-module.
4. When the access token expires, call `POST /api/auth/refresh` with the
   refresh token as the bearer token to get a new pair.

```ts
@Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)   // any of these roles
@Get('users')
findAll() { ... }

@Permissions(PermissionName.USERS_CREATE)      // must hold this permission
@Post('users')
create(@Body() dto: CreateUserDto) { ... }
```

Permissions are resolved through the user's roles (`role.permissions`),
not stored directly on the user — change what a role can do in one place
and every user holding it picks it up immediately.

## Extending it

- **New library**: `nest g library <name>` (with `nest-cli.json` present,
  the CLI knows this is a monorepo and will ask for a path — use `libs/`).
- **New permission**: add to `PermissionName` in `libs/common`, attach it
  to a role in `libs/database/src/seeds/seed.ts`, re-run `npm run seed`.
- **Migrations instead of `synchronize`**: flip `NODE_ENV=production` (sync
  auto-disables), then `npm run migration:generate -- src/migrations/Init`
  and `npm run migration:run`.

## Notes on what's deliberately minimal

This is a starting template, not a finished product — a few things you'll
likely want to add before shipping: rate limiting on `/auth/login`,
email verification, password reset flow, refresh-token rotation on every
use (currently it's replace-on-refresh but not single-use-enforced), and
structured logging/audit trail if you're in a regulated-data context.
