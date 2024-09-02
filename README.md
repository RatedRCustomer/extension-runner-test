# Suppa | Permission Service

## Technology stack
### Main
- Type Scrypt
- Nest
- Redis
- Knex
- RabbitMQ
- PostgreSQL
- Express (temp)

### Additional
- Prettier
- ESLint

## Installation

```bash
$ pnpm install
```

## Environments
Before next step, you must set up the project environments - ``.env`` file.
Do you have an example - ``.env.example`` file.


## Data Base and Migrations
Before run migrations, you must create a schema and add it to the project environment ``DB_SCHEMA`` filed.

```bash
# Run migrations (temporary not used)
$ pnpm build && migration:run

# Revert migrations
$ pnpm migration:revert

# List of migrations
$ pnpm migration:list

# Create a migration file in the project
$ pnpm migration:create
```

## Running the app
```bash
# Development
$ pnpm start

# Watch mode
$ pnpm start:dev

# Production mode
$ pnpm build && start:prod
```

## Business logic
Temporarily empty
