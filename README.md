# 9ja Doorstep

Order management for 9ja Doorstep, a cash-on-delivery last-mile courier in Port Harcourt.

## Setup

Requires Node 22+, pnpm 11 and Docker.

```sh
pnpm install
cp apps/web/.env.example apps/web/.env
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
pnpm dev
```

To use an existing Postgres instead of Docker, create an empty database and set `DATABASE_URL` in `apps/web/.env`.

## Scripts

| Command           | What it does                 |
| ----------------- | ---------------------------- |
| `pnpm dev`        | App on http://localhost:3000 |
| `pnpm storybook`  | Components on port 6006      |
| `pnpm typecheck`  | Type check every package     |
| `pnpm lint`       | Lint the app                 |
| `pnpm db:migrate` | Apply migrations             |
| `pnpm db:reset`   | Drop everything and migrate  |
| `pnpm db:seed`    | Load sample data             |

## Layout

- `apps/web`: the Next.js app (`app`, `actions`, `db`, `integrations`, `lib`)
- `packages/shared-ui`: primitives, components and their stories

## Sample accounts

The seed creates `admin@9jadoorstep.test`. Every seeded account uses the password `password123`, and staff, riders and merchants sign in with phones `08030000002` to `08030000010`.
