# Overview

## Purpose

This repository is a **NestJS monorepo template** that demonstrates production-oriented patterns for building APIs with:

- **Role-Based Access Control (RBAC)** using proper many-to-many relationships between users, roles, and permissions
- **JWT authentication** with separate access and refresh tokens
- **Dynamic NestJS modules** that load configuration from environment variables at runtime
- **TypeORM + MariaDB** for persistence, with seed data and migration support
- **Docker Compose** for local development and deployment

It is intended as a starting point — not a finished product. Core auth and authorization flows are implemented; features like email verification, password reset, and rate limiting are left for you to add.

## Key features

| Feature | Description |
|---------|-------------|
| Full RBAC | `User` ↔ `Role` ↔ `Permission` as many-to-many entities |
| Dual authorization | Role checks (`@Roles`, any-of) and permission checks (`@Permissions`, all-of) |
| JWT auth | Access + refresh tokens; refresh tokens stored as bcrypt hashes on the user row |
| Global guards | JWT authentication and authorization guards applied app-wide with opt-out via `@Public()` |
| Dynamic modules | `AuthModule.forRootAsync()` and `DatabaseModule.forRootAsync()` |
| Swagger | OpenAPI docs auto-generated at `/api/docs` |
| Seeding | Idempotent seed script for roles, permissions, and a super-admin user |
| Docker | Multi-stage Dockerfile + Compose stack (API, MariaDB, Adminer) |

## Tech stack

| Layer | Technology | Version |
|-------|------------|---------|
| Runtime | Node.js | 20 |
| Framework | NestJS | 10.x |
| Language | TypeScript | 5.x |
| ORM | TypeORM | 0.3.x |
| Database | MariaDB | 11 |
| Auth | Passport + `@nestjs/jwt` | — |
| Validation | class-validator / class-transformer | — |
| API docs | `@nestjs/swagger` | 7.x |
| Containerization | Docker + Docker Compose | — |

## Default roles and permissions

### Roles

| Role | Slug | Default permissions |
|------|------|---------------------|
| Super Admin | `super_admin` | All permissions |
| Admin | `admin` | `users:read`, `users:create`, `users:update`, `roles:read` |
| Manager | `manager` | `users:read` |
| User | `user` | None |

### Permissions

| Permission | Slug |
|------------|------|
| Read users | `users:read` |
| Create users | `users:create` |
| Update users | `users:update` |
| Delete users | `users:delete` |
| Read roles | `roles:read` |
| Manage roles | `roles:manage` |

Permissions are defined in `libs/common/src/enums/permission.enum.ts`. Roles are bundles of permissions defined in the seed script.

## What is deliberately minimal

The template intentionally omits several features you may want before production:

- Rate limiting on `/auth/login`
- Email verification and password reset
- Single-use refresh token rotation enforcement
- Structured logging and audit trails
- Unit and integration tests (no test files included yet)
- Role/permission management REST endpoints (entities and guards exist; CRUD endpoints do not)

See the [Development Guide](./development-guide.md) for how to extend the project.
