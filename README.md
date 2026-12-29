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

Every seeded account uses the password `password123`. Sign in as `admin@9jadoorstep.test`, `joy.wike@9jadoorstep.test` (staff), `sunday.pepple@9jadoorstep.test` (rider) or `moadop.desk@9jadoorstep.test` (merchant).

## Sign in

[Better Auth](https://better-auth.com) handles sessions and passwords. Set `BETTER_AUTH_SECRET` in `apps/web/.env` to a long random value, for example from `openssl rand -base64 32`. Only an admin can add people or set a password, and nobody can read one back.

## Google sign in

Only admin, staff and rider emails can use it.

Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `apps/web/.env`, and add `<your app url>/api/auth/callback/google` as an authorised redirect URI in the Google console.

## Schemas

Validation schemas and types in `apps/web/lib/api` are generated, so don't edit them. After changing a table or `apps/web/openapi/build.ts`, run `pnpm openapi` and commit the result.

## Arrival times

Set `GOOGLE_MAPS_API_KEY` (Routes API, billing on) for road distance with traffic. Without it you get a rough estimate from OpenStreetMap, or none if it cannot find the address. `GEOCODE_MODE=off` stops addresses being sent to OpenStreetMap.
