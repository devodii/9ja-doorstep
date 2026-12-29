# Changelog

## M0: project setup

- pnpm workspace with the Next.js app and the shared component library.
- Design tokens, light and dark themes, and Storybook previews for the core components.
- Animated splash and loading screens.
- CI for formatting, types, lint, builds and migrations.
- Postgres with Drizzle and the first migration (`pg_trgm`, `order_ref_seq`).

## M1: data layer

- Tables for branches, zones, merchants, accounts, orders, events, settlements, webhooks, outbox and idempotency keys.
- Role permissions and row ownership declared once per table.
- Validation schemas built from the tables.
- Server actions on `actionHandler`, which checks sign-in, role and input.
- Phone input with a country picker, combobox and radio cards.
- Seed with one branch, 40 zones, two merchants, five riders and 40 orders.

## M2: staff portal

- Sign in with email or Google, session routing by role, and the staff, rider and merchant shells.
- Staff board with view tabs, filters, search, sorting and live updates.
- Admin people page to add and edit staff and riders, with passwords that can be revealed.
- New order form with a repeat number warning, and the order page with status changes, rider assignment, calls, comments and timeline.
- Redesigned order page with a delivery journey, custom status reasons and a Christmas hat on the rider portal.
- Validation schemas and types are generated from an OpenAPI document built from the tables.
- Riders page, settings for merchants, zones and branch hours, and bulk assign and status changes on the board.
- Date and time pickers, a single status menu on the order page, and avatar and product images in the sample data.
- The order page shows the delivery address on a map with a directions link.
- A redesigned order timeline grouped by day, with clearer rider assignment entries.
- Merchants and zones are paginated in settings.

## M3: rider portal

- Today's list, the order page, 7 days of history, call, start, delivered and failed.
- Location sharing with arrival times on the order page.
- Installable on the phone, and status changes are saved while offline.

## M4: merchant portal

- Order list with search, booking, one order's page with edit, cancel and comments.
- Admins add merchant logins from Settings. Settlements and API keys come with M9 and M6.

## M5: customer tracking

- A tracking page per order with progress, rider, map and arrival time, and a find my order page.
- Staff can copy the tracking link. A text message with the link is queued when delivery starts, and is sent once the worker exists (M7).
- The rider drawing wears the Christmas hat on every page.

## M6: REST API

- `/api/v1` for orders, events, comments, riders, zones, merchants and tracking. Docs at `/docs/api`.
- API keys for admins and merchants: shown once, revocable.
- Signing out now asks for confirmation.

Webhook endpoints come with M7 and settlement endpoints with M9.

- The find my order page has its own animated scene, and buttons show the rider while they work.
- Find my order now takes just a tracking code. Find my order and tracking open with the rider intro.

## M7: webhooks and notifications

- Signed webhooks with retries, managed on the developers page and over the API (`GET /deliveries` lists what was sent). Docs at `/docs/webhooks`.
- Removed the Telegram fields. No customer texts until an SMS provider is chosen.
- Alerts on the board: due soon with no rider, not called yet, out over 3 hours.

The Telegram bot (M8) is not being built.

## M9: settlements

- Staff settle delivered orders per merchant, hold some over, set missing fees and mark the payout paid.
- Merchants see their settlements and export them as CSV. `GET /settlements` and `GET /settlements/{ref}`.
- A cash sheet per rider per day.
- Webhook endpoints must use https, and `settlement.paid` is sent when a payout is marked paid.

## M10: live map

- A staff map of riders seen in the last 30 minutes, with their orders on the way.
- The tracking page only shows a rider position newer than 10 minutes.

## Rider screens

- Today and History are one table with search and filters, and compact cards on phones.
- The location notice says whether location is blocked or just not found, with a retry.

## Sign in

- Better Auth replaces the hand written sessions, password sealing and Google flow.
- Admins can set a new password for anyone but can no longer read one.
- Set `BETTER_AUTH_SECRET`. `PASSWORD_KEY` and `SESSION_SECRET` are gone. The Google redirect URI is now `/api/auth/callback/google`.

## Copying numbers and the dashboard entrance

- A copy button sits beside every recipient's number on the order lists.
- The rider rides off as the dashboard settles in. It is skipped when reduced motion is on.
