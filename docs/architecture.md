# Architecture

## Monorepo layout

This project uses the [NestJS monorepo](https://docs.nestjs.com/cli/monorepo) pattern: one workspace with a single HTTP application and shared libraries.

```
nestjs-rbac-monorepo/
├── apps/
│   └── api/                    # HTTP entrypoint — wires modules together
│       └── src/
│           ├── main.ts         # Bootstrap, Swagger, global prefix
│           └── app.module.ts   # Root module, global guards
├── libs/
│   ├── auth/                   # Authentication & authorization
│   ├── users/                  # User/Role/Permission entities & CRUD
│   ├── database/               # TypeORM config, data source, seeds
│   └── common/                 # Shared enums (RoleName, PermissionName)
├── docker/
│   ├── Dockerfile              # Multi-stage production build
│   └── docker-compose.yml      # API + MariaDB + Adminer
├── docs/                       # Project documentation
├── nest-cli.json               # Monorepo project definitions
├── tsconfig.json               # Path aliases (@app/*)
└── package.json
```

## Path aliases

Libraries are imported via TypeScript path aliases configured in `tsconfig.json`:

| Alias | Path |
|-------|------|
| `@app/auth` | `libs/auth/src` |
| `@app/users` | `libs/users/src` |
| `@app/database` | `libs/database/src` |
| `@app/common` | `libs/common/src` |

These aliases are mirrored in `nest-cli.json` so the Nest CLI can build each project independently.

## Module dependency graph

```mermaid
graph TD
    AppModule --> ConfigModule
    AppModule --> DatabaseModule
    AppModule --> AuthModule
    AppModule --> UsersModule
    AuthModule --> UsersModule
    UsersModule --> TypeOrmModule
    DatabaseModule --> TypeOrmModule
```

### `apps/api` — Application layer

The API app is a thin composition root. It:

1. Loads environment config globally via `ConfigModule`
2. Registers `DatabaseModule.forRootAsync()` for TypeORM
3. Registers `AuthModule.forRootAsync()` with JWT secrets from config
4. Imports `UsersModule` for user endpoints
5. Registers three global guards in order: `JwtAuthGuard` → `RolesGuard` → `PermissionsGuard`

### `libs/database` — Persistence layer

`DatabaseModule` is a dynamic module that builds the TypeORM connection from `ConfigService`:

- **Driver:** MariaDB
- **Entities:** `User`, `Role`, `Permission`
- **Synchronize:** enabled when `NODE_ENV !== 'production'`
- **CLI data source:** `libs/database/src/data-source.ts` (used for migrations only)

### `libs/auth` — Authentication layer

`AuthModule` is a global dynamic module providing:

- **Strategies:** Local (login), JWT (access), JWT Refresh
- **Guards:** JwtAuthGuard, LocalAuthGuard, JwtRefreshAuthGuard, RolesGuard, PermissionsGuard
- **Decorators:** `@Public()`, `@Roles()`, `@Permissions()`, `@CurrentUser()`
- **Controller:** `/auth/*` endpoints

JWT secrets and expiry values are injected via `AUTH_MODULE_OPTIONS`, not hardcoded.

### `libs/users` — Domain layer

`UsersModule` owns the RBAC domain:

- TypeORM entities and repositories
- `UsersService` for user CRUD and role assignment
- `UsersController` with role- and permission-protected routes

### `libs/common` — Shared types

Exports `RoleName` and `PermissionName` enums used across auth, users, and seed scripts. Keeping enums in a shared library avoids circular dependencies.

## Data model

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned_to
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : included_in

    users {
        uuid id PK
        varchar email UK
        varchar password
        varchar firstName
        varchar lastName
        boolean isActive
        varchar currentHashedRefreshToken
        datetime createdAt
        datetime updatedAt
    }

    roles {
        uuid id PK
        varchar name UK
        varchar description
    }

    permissions {
        uuid id PK
        varchar name UK
        varchar description
    }

    user_roles {
        uuid user_id FK
        uuid role_id FK
    }

    role_permissions {
        uuid role_id FK
        uuid permission_id FK
    }
```

### Design decisions

1. **Permissions live on roles, not users.** A user's effective permissions are the union of permissions from all assigned roles. Changing a role's permissions immediately affects every user holding that role.

2. **Users can hold multiple roles.** The `user_roles` join table supports many-to-many assignment.

3. **Refresh tokens are hashed.** Only a bcrypt hash of the current refresh token is stored on the user row. This allows revocation on logout and invalidates rotated tokens.

4. **Eager loading on entities.** `User.roles` and `Role.permissions` are loaded eagerly so guards can resolve authorization synchronously without extra queries.

5. **Password hashing in entity hooks.** `@BeforeInsert` / `@BeforeUpdate` on `User` hash plaintext passwords; updates that don't change the password skip re-hashing.

## Request lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant JwtAuthGuard
    participant RolesGuard
    participant PermissionsGuard
    participant Controller

    Client->>JwtAuthGuard: HTTP request + Bearer token
    alt Route is @Public()
        JwtAuthGuard->>Controller: Pass through
    else Valid JWT
        JwtAuthGuard->>JwtAuthGuard: Validate token, load user
        JwtAuthGuard->>RolesGuard: request.user set
    else Invalid/missing JWT
        JwtAuthGuard-->>Client: 401 Unauthorized
    end

    RolesGuard->>RolesGuard: Check @Roles() metadata
    alt No @Roles() or user has role
        RolesGuard->>PermissionsGuard: Continue
    else Missing role
        RolesGuard-->>Client: 403 Forbidden
    end

    PermissionsGuard->>PermissionsGuard: Check @Permissions() metadata
    alt No @Permissions() or user has all permissions
        PermissionsGuard->>Controller: Execute handler
    else Missing permission
        PermissionsGuard-->>Client: 403 Forbidden
    end
```

## Dynamic module pattern

Both `AuthModule` and `DatabaseModule` follow the NestJS dynamic module convention used by `@nestjs/typeorm` and `@nestjs/jwt`:

```typescript
// Static options
AuthModule.forRoot({ jwtSecret: '...', ... })

// Async options (used in this project)
AuthModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => ({
    jwtSecret: config.get('JWT_ACCESS_SECRET')!,
    // ...
  }),
  inject: [ConfigService],
})
```

This keeps secrets out of source code and allows the same compiled artifact to target different environments.
