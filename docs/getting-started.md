# Getting Started

## Prerequisites

- **Node.js** 20 or later
- **npm** (comes with Node.js)
- **Docker** and **Docker Compose** (recommended for database)

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd nestjs-rbac-monorepo

# Copy environment template
cp .env.example .env

# Install dependencies
npm install
```

Edit `.env` and change JWT secrets and admin credentials before any non-local use.

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Set to `production` to disable schema sync |
| `PORT` | `3000` | HTTP port for the API |
| `DB_HOST` | `mariadb` | MariaDB host (`localhost` when running API locally) |
| `DB_PORT` | `3306` | MariaDB port |
| `DB_USERNAME` | `nest` | Database user |
| `DB_PASSWORD` | `nest_password` | Database password |
| `DB_DATABASE` | `nest_rbac` | Database name |
| `DB_ROOT_PASSWORD` | `root_password` | MariaDB root password (Docker only) |
| `JWT_ACCESS_SECRET` | — | Secret for access tokens (**change this**) |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access token lifetime |
| `JWT_REFRESH_SECRET` | — | Secret for refresh tokens (**change this**) |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh token lifetime |
| `SEED_ADMIN_EMAIL` | `admin@example.com` | Super-admin email for seed script |
| `SEED_ADMIN_PASSWORD` | `ChangeMe123!` | Super-admin password for seed script |

### Local API + Docker database

When running the API on your host machine but MariaDB in Docker, set:

```env
DB_HOST=localhost
```

The Docker Compose file sets `DB_HOST=mariadb` inside the API container automatically.

## Running with Docker Compose

Start the full stack (API + MariaDB + Adminer):

```bash
docker compose -f docker/docker-compose.yml up --build
```

Start only the database:

```bash
docker compose -f docker/docker-compose.yml up mariadb -d
```

### Services

| Service | URL | Notes |
|---------|-----|-------|
| API | `http://localhost:3000/api` | NestJS HTTP server |
| Swagger | `http://localhost:3000/api/docs` | Interactive API docs |
| Adminer | `http://localhost:8080` | Database admin UI |
| MariaDB | `localhost:3306` | Direct DB connection |

**Adminer login:**

- System: `MySQL`
- Server: `mariadb`
- Username: value of `DB_USERNAME`
- Password: value of `DB_PASSWORD`
- Database: value of `DB_DATABASE`

## Running locally (without Docker for API)

```bash
# Start MariaDB in Docker
docker compose -f docker/docker-compose.yml up mariadb -d

# Ensure DB_HOST=localhost in .env
npm run start:dev
```

The API runs with hot reload at `http://localhost:3000/api`.

## Database seeding

On first run, seed baseline roles, permissions, and the super-admin user:

```bash
npm run seed
```

The seed script is **idempotent** — safe to re-run. It upserts roles and permissions by name and only creates the admin user if one with that email does not exist.

After seeding, log in with the credentials from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

## NPM scripts

| Script | Description |
|--------|-------------|
| `npm run start:dev` | Start API with watch mode |
| `npm run start:debug` | Start API with debugger |
| `npm run start:prod` | Run compiled production build |
| `npm run build` | Compile the API |
| `npm run seed` | Seed roles, permissions, and admin user |
| `npm run lint` | Run ESLint with auto-fix |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run Jest tests |
| `npm run migration:generate` | Generate a TypeORM migration |
| `npm run migration:run` | Apply pending migrations |
| `npm run migration:revert` | Revert last migration |

## Production build

```bash
npm run build
NODE_ENV=production npm run start:prod
```

Or use the Docker image, which runs a multi-stage build and starts with `node dist/apps/api/main`.

### Production checklist

- [ ] Set `NODE_ENV=production` (disables TypeORM `synchronize`)
- [ ] Generate and run migrations instead of relying on sync
- [ ] Use strong, unique values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
- [ ] Change default database credentials
- [ ] Change seed admin credentials or remove seed access in production
- [ ] Do not expose Adminer or MariaDB port publicly

## Troubleshooting

### API cannot connect to database

- Verify MariaDB is running: `docker compose -f docker/docker-compose.yml ps`
- Check `DB_HOST` matches your setup (`mariadb` in Docker, `localhost` on host)
- Wait for the MariaDB health check to pass before the API starts (handled automatically in Compose)

### Seed fails with connection error

Ensure MariaDB is reachable with the credentials in `.env`. Run seed from the host with `DB_HOST=localhost` if the database container exposes port 3306.

### 401 on all routes

Most routes require a valid JWT. Use `@Public()` for unauthenticated routes, or obtain a token via `/api/auth/login` or `/api/auth/register`.

### Schema out of sync in production

With `NODE_ENV=production`, `synchronize` is disabled. Use migrations:

```bash
npm run migration:generate -- src/migrations/YourMigrationName
npm run migration:run
```
