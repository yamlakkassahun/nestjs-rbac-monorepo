# Authentication & Authorization

## Authentication flow

The API uses **JWT bearer tokens** with a two-token model:

| Token | Purpose | Lifetime | Secret |
|-------|---------|----------|--------|
| Access token | Authenticate API requests | Short (default 15m) | `JWT_ACCESS_SECRET` |
| Refresh token | Obtain new token pairs | Long (default 7d) | `JWT_REFRESH_SECRET` |

### Register or login

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123",
  "firstName": "Jane",
  "lastName": "Doe"
}
```

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "ChangeMe123!"
}
```

Both return:

```json
{
  "accessToken": "eyJhbG...",
  "refreshToken": "eyJhbG...",
  "user": {
    "id": "uuid",
    "email": "admin@example.com",
    "firstName": "Super",
    "lastName": "Admin",
    "roles": ["super_admin"]
  }
}
```

New users registered via `/auth/register` are assigned the default `user` role.

### Authenticated requests

Send the access token on every protected request:

```http
GET /api/users
Authorization: Bearer <accessToken>
```

### Refresh tokens

When the access token expires:

```http
POST /api/auth/refresh
Authorization: Bearer <refreshToken>
```

Returns a new access + refresh token pair. The old refresh token hash is replaced in the database, invalidating the previous refresh token.

### Logout

```http
POST /api/auth/logout
Authorization: Bearer <accessToken>
```

Clears the stored refresh token hash, revoking refresh capability for that user session.

## Passport strategies

| Strategy | Name | Used by | Validates |
|----------|------|---------|-----------|
| Local | `local` | `POST /auth/login` | Email + password |
| JWT Access | `jwt` | Global `JwtAuthGuard` | Access token signature and expiry |
| JWT Refresh | `jwt-refresh` | `POST /auth/refresh` | Refresh token + bcrypt hash match |

### Access token validation

1. Extract JWT from `Authorization: Bearer` header
2. Verify signature with `JWT_ACCESS_SECRET`
3. Load user by `sub` (user ID) from payload
4. Attach full user entity (with roles and permissions) to `request.user`

### Refresh token validation

1. Extract JWT from `Authorization: Bearer` header
2. Verify signature with `JWT_REFRESH_SECRET`
3. Load user and compare raw token against `currentHashedRefreshToken` via bcrypt
4. Reject if hash is missing (logged out) or does not match (rotated/revoked)

## Global guards

Three guards are registered globally in `app.module.ts`:

```typescript
{ provide: APP_GUARD, useClass: JwtAuthGuard },
{ provide: APP_GUARD, useClass: RolesGuard },
{ provide: APP_GUARD, useClass: PermissionsGuard },
```

Execution order matters: authenticate first, then authorize.

### JwtAuthGuard

- **Default:** all routes require a valid access token
- **Opt-out:** decorate route or controller with `@Public()`

### RolesGuard

- **Default:** no role requirement (passes through)
- **Opt-in:** decorate with `@Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)`
- **Logic:** user must hold **at least one** of the listed roles (any-of)

### PermissionsGuard

- **Default:** no permission requirement (passes through)
- **Opt-in:** decorate with `@Permissions(PermissionName.USERS_CREATE)`
- **Logic:** user must hold **all** listed permissions (all-of), resolved through their roles

Both authorization guards also respect `@Public()` and skip checks when no metadata is present.

## Decorators

### `@Public()`

Marks a route as unauthenticated. Used on register, login, and refresh endpoints.

```typescript
@Public()
@Post('login')
login() { ... }
```

### `@Roles(...roles: RoleName[])`

Requires the authenticated user to have at least one of the specified roles.

```typescript
@Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
@Get()
findAll() { ... }
```

### `@Permissions(...permissions: PermissionName[])`

Requires the authenticated user to have all specified permissions (via any of their roles).

```typescript
@Permissions(PermissionName.USERS_CREATE)
@Post()
create(@Body() dto: CreateUserDto) { ... }
```

### `@CurrentUser()`

Parameter decorator that injects the authenticated user from `request.user`.

```typescript
@Post('logout')
logout(@CurrentUser() user: User) { ... }
```

## Role vs permission checks

| Aspect | `@Roles()` | `@Permissions()` |
|--------|------------|------------------|
| Granularity | Coarse (named roles) | Fine (specific actions) |
| Match logic | Any-of | All-of |
| Best for | Admin-only sections | Action-level control |
| Data source | `user.roles[].name` | `user.roles[].permissions[].name` |

**Recommendation:** prefer `@Permissions()` for endpoint protection — it decouples authorization from role names. Use `@Roles()` when access is inherently tied to a role identity (e.g., super-admin-only operations).

## How permissions are resolved

Permissions are **not stored on the user**. Resolution path:

```
User → roles (many-to-many) → permissions (many-to-many)
```

The `PermissionsGuard` flattens all permissions from all user roles into a set and checks that every required permission is present.

Changing a role's permissions in the database immediately affects all users with that role — no per-user permission cache to invalidate.

## Security notes

### Implemented

- Passwords hashed with bcrypt (cost factor 12)
- Refresh tokens stored as bcrypt hashes, never plaintext
- Refresh token invalidated on logout
- Refresh token rotated on each refresh call
- Inactive users (`isActive: false`) cannot authenticate
- JWT secrets loaded from environment, not source code
- `ValidationPipe` strips unknown properties (`whitelist: true`)

### Not implemented (add before production)

- Rate limiting on login/register
- Account lockout after failed attempts
- Email verification
- Password reset flow
- Single-use refresh token enforcement (current token is replaced but old token is not tracked separately)
- Token blocklist / session management beyond one refresh hash per user
- HTTPS termination (handle at reverse proxy level)

## JWT payload

Both access and refresh tokens share the same payload shape:

```typescript
interface JwtPayload {
  sub: string;   // User UUID
  email: string;
}
```

Roles and permissions are **not** embedded in the token. They are loaded from the database on each request, ensuring authorization reflects current database state.
