# API Reference

Base URL: `http://localhost:3000/api`

Interactive documentation: [Swagger UI](http://localhost:3000/api/docs)

All request bodies are JSON. Validation errors return `400 Bad Request` with details from class-validator.

## Authentication endpoints

These endpoints are public (`@Public()`) and do not require an access token unless noted.

### Register

```http
POST /api/auth/register
```

**Request body:**

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| `email` | string | Yes | Valid email |
| `password` | string | Yes | Min 8 characters |
| `firstName` | string | Yes | — |
| `lastName` | string | Yes | — |

**Response:** `201 Created` — token pair and user summary (same shape as login).

**Notes:** Assigns the default `user` role. Returns `409 Conflict` if email is already registered.

---

### Login

```http
POST /api/auth/login
```

**Request body:**

| Field | Type | Required |
|-------|------|----------|
| `email` | string | Yes |
| `password` | string | Yes |

**Response:** `200 OK`

```json
{
  "accessToken": "string",
  "refreshToken": "string",
  "user": {
    "id": "uuid",
    "email": "string",
    "firstName": "string",
    "lastName": "string",
    "roles": ["super_admin"]
  }
}
```

**Errors:** `401 Unauthorized` for invalid credentials or inactive account.

---

### Refresh tokens

```http
POST /api/auth/refresh
Authorization: Bearer <refreshToken>
```

**Response:** `200 OK` — new token pair (same shape as login).

**Errors:** `401 Unauthorized` if refresh token is invalid, expired, or revoked.

---

### Logout

```http
POST /api/auth/logout
Authorization: Bearer <accessToken>
```

**Response:** `200 OK`

```json
{ "success": true }
```

Revokes the stored refresh token. The access token remains valid until it expires.

## User endpoints

All user endpoints require a valid access token.

### List users

```http
GET /api/users
Authorization: Bearer <accessToken>
```

**Authorization:** `@Roles(ADMIN, SUPER_ADMIN)` — user must be admin or super admin.

**Response:** `200 OK` — array of user objects.

---

### Get user by ID

```http
GET /api/users/:id
Authorization: Bearer <accessToken>
```

**Authorization:** `@Permissions(USERS_READ)`

**Response:** `200 OK` — user object.

**Errors:** `404 Not Found` if user does not exist.

---

### Create user

```http
POST /api/users
Authorization: Bearer <accessToken>
```

**Authorization:** `@Permissions(USERS_CREATE)`

**Request body:** Same as register (email, password, firstName, lastName).

**Response:** `201 Created` — created user entity.

**Errors:** `409 Conflict` if email already exists.

## HTTP status codes

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Resource created |
| `400` | Validation error or malformed request |
| `401` | Missing or invalid authentication |
| `403` | Authenticated but insufficient role/permission |
| `404` | Resource not found |
| `409` | Conflict (duplicate email) |

## Example: full auth workflow

```bash
# 1. Login as super admin (after seeding)
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"ChangeMe123!"}'

# 2. List users (requires admin role)
curl -s http://localhost:3000/api/users \
  -H "Authorization: Bearer <accessToken>"

# 3. Create a user (requires users:create permission)
curl -s -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"email":"new@example.com","password":"SecurePass123","firstName":"New","lastName":"User"}'

# 4. Refresh when access token expires
curl -s -X POST http://localhost:3000/api/auth/refresh \
  -H "Authorization: Bearer <refreshToken>"

# 5. Logout
curl -s -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer <accessToken>"
```

## Extending the API

To add new endpoints with authorization:

```typescript
import { Controller, Get } from '@nestjs/common';
import { Roles, Permissions } from '@app/auth';
import { RoleName, PermissionName } from '@app/common';

@Controller('reports')
export class ReportsController {
  @Permissions(PermissionName.USERS_READ)
  @Get()
  findAll() {
    return [];
  }

  @Roles(RoleName.SUPER_ADMIN)
  @Get('admin')
  adminOnly() {
    return { secret: true };
  }
}
```

Register the controller in a module imported by `AppModule`. Global guards apply automatically.
