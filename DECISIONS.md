# Decisions

## D-001: Six order statuses

- Date: 2026-12-29
- Milestone: M0
- Decision: Statuses are pending, booked, in_transit, delivered, failed, cancelled. Booked means the recipient confirmed. Failed can return to booked.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-002: Text columns for enums

- Date: 2026-12-29
- Milestone: M0
- Decision: Status, role, source, kind and visibility are text columns with TypeScript enums, not Postgres enums.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-003: Reason codes live in config

- Date: 2026-12-29
- Milestone: M0
- Decision: Reason codes are a config list per status in `lib/status.ts`, validated in the order actions.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-004: Unassigned means no rider

- Date: 2026-12-29
- Milestone: M0
- Decision: Unassigned is `rider_id IS NULL`. No placeholder rider.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-005: One event log

- Date: 2026-12-29
- Milestone: M0
- Decision: Comments, status history, edits, assignments, calls and attachments are all rows in `order_events`. Append only.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-006: Items are JSON on the order

- Date: 2026-12-29
- Milestone: M0
- Decision: A products table arrives only with stock tracking.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-007: Money is whole naira

- Date: 2026-12-29
- Milestone: M0
- Decision: Integer columns.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-008: Merchants and recipients differ

- Date: 2026-12-29
- Milestone: M0
- Decision: Merchants are users with a role. Recipients have no account and use a tracking token.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-009: Branch is the tenancy boundary

- Date: 2026-12-29
- Milestone: M0
- Decision: No organisation table.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-010: Side effects go through outbox

- Date: 2026-12-29
- Milestone: M0
- Decision: Webhook, Telegram and SMS channels default to mock mode. Webhook mock still signs and sends over HTTP to an in-app sink.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-011: Telegram bot scope

- Date: 2026-12-29
- Milestone: M0
- Decision: The bot does push, one-tap status, photo and voice capture, live location, reply-to-comment, merchant group cards, digests, lookup and login codes. It does not create or list orders.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-012: Call buttons are logged

- Date: 2026-12-29
- Milestone: M0
- Decision: Call buttons go through `/go/call/[ref]`, which logs a call event and redirects to `tel:`.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-013: No WhatsApp

- Date: 2026-12-29
- Milestone: M0
- Decision: No WhatsApp parsing, integration or links.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-014: Email sign in, Google and API keys

- Date: 2026-12-29
- Milestone: M2
- Decision: People sign in with email and password. Staff, riders and admins can also use Google, for an account an admin already created. Sessions sit behind `resolvePrincipal`, and API keys resolve to the same Principal type.
- Why: Asked for by the owner. Google sign in never creates accounts, so nobody can let themselves in.
- Alternatives rejected: Phone sign in from the build plan, and open sign up with Google.

## D-015: Polling for realtime

- Date: 2026-12-29
- Milestone: M0
- Decision: The board polls on the `order_events.id` cursor. Server-sent events can replace it later with no schema change.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-016: Telegram file ids for attachments

- Date: 2026-12-29
- Milestone: M0
- Decision: Telegram photos and voice notes are stored as file ids and proxied. Images uploaded in the app follow D-030.
- Why: Decided in the build plan.
- Alternatives rejected: Not specified in the plan.

## D-017: Monorepo following stellar-tools

- Date: 2026-12-29
- Milestone: M0
- Decision: `apps/web` holds the app, `packages/shared-ui` holds components and Storybook. No `src/` directory.
- Why: Asked for by the owner.
- Alternatives rejected: Single app with `src/server`.

## D-018: `actions/` replaces `src/server/services`

- Date: 2026-12-29
- Milestone: M0
- Decision: Domain functions live in `apps/web/actions`, the database in `apps/web/db`, outbound channels in `apps/web/integrations`.
- Why: Asked for by the owner.
- Alternatives rejected: The layout in plan section 3.

## D-019: The principal is never an argument

- Date: 2026-12-29
- Milestone: M0
- Decision: Actions resolve the caller on the server. Telegram and cron code set it through a server-only wrapper.
- Why: Exported server actions are callable by clients, so a principal argument could be forged.
- Alternatives rejected: `(principal, input)` on exported actions.

## D-020: No automated test suites

- Date: 2026-12-29
- Milestone: M0
- Decision: Done-when checks are run by hand against the running app, with Playwright MCP and real requests.
- Why: Asked for by the owner.
- Alternatives rejected: Vitest and Playwright suites.

## D-021: Reason can change without a status change

- Date: 2026-12-29
- Milestone: M0
- Decision: `setStatus` accepts the current status when only the reason or note changes.
- Why: Staff mark a pending order as not picking calls, which the transition table does not allow.
- Alternatives rejected: Adding self transitions to every status.

## D-022: Extra failed reasons

- Date: 2026-12-29
- Milestone: M0
- Decision: `failed` also accepts `customer_unavailable` and `expired`.
- Why: Asked for by the owner.
- Alternatives rejected: A separate expired status.

## D-023: Idempotency keys table

- Date: 2026-12-29
- Milestone: M0
- Decision: A thirteenth table stores `Idempotency-Key` for 24 hours.
- Why: Retries must not record anything twice.
- Alternatives rejected: In-memory storage.

## D-024: Payment mode on delivery

- Date: 2026-12-29
- Milestone: M0
- Decision: Orders record how the money was collected: cash, transfer or POS. The currency picker offers only NGN.
- Why: Asked for by the owner. D-007 keeps money in naira.
- Alternatives rejected: Amount only.

## D-025: Chip instead of Badge

- Date: 2026-12-29
- Milestone: M0
- Decision: One `Chip` covers badges and status labels. A tone only sets `--tone`, and the colors come from theme variables.
- Why: Fewer overlapping components.
- Alternatives rejected: Separate Badge and StatusBadge.

## D-026: Filters and sorting run on the server

- Date: 2026-12-29
- Milestone: M0
- Decision: `DataTable` and `FilterBar` are controlled and send their state with pagination.
- Why: Client filtering only searches the loaded page.
- Alternatives rejected: TanStack filtered row model.

## D-027: Roles per action, one row filter

- Date: 2026-12-29
- Milestone: M2
- Decision: Each action lists the roles that may call it, and `ownOrders` limits order queries to the caller's branch, deliveries or merchant.
- Why: The permission table was more than the app needs. Actions still check, because the UI reaches them directly without passing through the REST API.
- Alternatives rejected: A per table and per column permission policy, and no check inside actions.

## D-028: Users are called accounts

- Date: 2026-12-29
- Milestone: M1
- Decision: The table, actions and fields use account
- Why: Matches stellar-tools
- Alternatives rejected: Keeping users

## D-029: One handler for every action

- Date: 2026-12-29
- Milestone: M2
- Decision: `actionHandler` does sign-in, role, validation, rate limit and idempotency checks. An action without a schema receives no arguments. REST routes in M6 call the same actions.
- Why: One place to get the checks right.
- Alternatives rejected: A second `apiHandler` for REST routes.

## D-030: Uploads fall back to local disk

- Date: 2026-12-29
- Milestone: M1
- Decision: UploadThing is used when UPLOADTHING_TOKEN is set, otherwise files go to public/uploads
- Why: The app runs without third party keys
- Alternatives rejected: Requiring the token in development

## D-031: Cursors are offsets

- Date: 2026-12-29
- Milestone: M1
- Decision: The cursor is an opaque string holding an offset
- Why: It works with every sort order
- Alternatives rejected: Keyset pagination per sort column

## D-033: Phones use libphonenumber

- Date: 2026-12-29
- Milestone: M1
- Decision: Numbers are stored as E.164 and parsed with Nigeria as the default country
- Why: One library handles the input and the server
- Alternatives rejected: A Nigeria only regular expression

## D-035: Admins can read staff and rider passwords

- Date: 2026-12-29
- Milestone: M2
- Decision: Passwords are stored encrypted with `PASSWORD_KEY` (AES-256-GCM) instead of hashed. A signed in admin can reveal one staff or rider password at a time.
- Why: Asked for by the owner, who creates every account and hands out the passwords.
- Alternatives rejected: One way hashes with admin resets. Anyone holding both the database and the key can read every password, so keep the key out of database backups.

## D-036: Teams can add their own status reasons

- Date: 2026-12-29
- Milestone: M2
- Decision: Built in reason codes stay in `lib/status.ts`. Admins and staff add more from the status sheet, stored per status in `reasons`.
- Why: Asked for by the owner. Built in codes stay in code because board views depend on them.
- Alternatives rejected: Moving every reason into the database, which would leave a new install with none.

## D-037: Christmas hat and clearer surfaces

- Date: 2026-12-29
- Milestone: M2
- Decision: `data-season` on the page on the rider portal gives the rider a Santa hat from 1 December to 6 January. No other screen is decorated. Light mode has a tinted page, white cards, grey secondary text and visible input borders.
- Why: Asked for by the owner. The copied theme gave no contrast between page, card and text.
- Alternatives rejected: Lights, snow and icons around the pages, which the owner found cluttered.

## D-038: Schemas are generated from an OpenAPI document

- Date: 2026-12-29
- Milestone: M2
- Decision: `openapi/build.ts` writes `openapi.json` from the Drizzle tables, and `@hey-api/openapi-ts` generates the types and zod schemas in `lib/api`. Parsers OpenAPI can't describe (phone, email, date, slug) live in `lib/formats.ts`. CI fails if the generated files are out of date.
- Why: Asked for by the owner. A table change reaches validation, types and the future API document with one command.
- Alternatives rejected: Hand written zod schemas and our own wrapper over drizzle-zod.

## D-039: Our own date and time picker

- Date: 2026-12-29
- Milestone: M2
- Decision: One field opens a calendar with a half hour time select, built from shadcn's Calendar, Popover and Select
- Why: The native inputs looked out of place and shadcn has no time picker of its own
- Alternatives rejected: Native date and time inputs, two boxes side by side which overlapped in narrow columns

## D-040: Sample images come from public services

- Date: 2026-12-29
- Milestone: M2
- Decision: The seed uses DiceBear avatars and DummyJSON product photos
- Why: The owner wants to see real looking images while building
- Alternatives rejected: Committing image files. These links are for sample data only, real uploads still go to UploadThing

## D-041: The order page embeds Google Maps

- Date: 2026-12-29
- Milestone: M2
- Decision: The address is shown with Google's keyless map embed
- Why: Orders have an address and no coordinates, and Google can search an address
- Alternatives rejected: Leaflet now, which needs coordinates we do not have until M10

## D-042: Arrival times come from Google Routes, with a rough fallback

- Date: 2026-12-29
- Milestone: M3
- Decision: With `GOOGLE_MAPS_API_KEY` set, the rider's position and the delivery address go to Google Routes for road distance and time with traffic. Without it the app geocodes with OpenStreetMap and shows a straight line estimate labelled "Roughly". Results are cached for a minute per order
- Why: The owner needs accurate times, and OpenStreetMap does not know many Port Harcourt streets
- Alternatives rejected: OpenStreetMap only, and the public OSRM demo server, which is not for production

## D-043: Riders share location only while the app is open

- Date: 2026-12-29
- Milestone: M3
- Decision: The rider portal sends the phone's position every 20 seconds, and an assigned order takes that position. Merchants only see it while the order is on the way
- Why: A web app cannot track in the background, and a rider's position between jobs is not the merchant's business
- Alternatives rejected: A native app

## D-044: Status changes queue on the phone when offline

- Date: 2026-12-29
- Milestone: M3
- Decision: Updates wait in IndexedDB with their idempotency key and send on reconnect. Signing out clears the saved data
- Why: Riders lose signal, and the key stops a resent update counting twice
- Alternatives rejected: Background Sync, which iOS does not support

## D-045: The rider drawing wears the Christmas hat everywhere

- Date: 2026-12-29
- Milestone: M5
- Decision: `RiderScene` shows the hat from 1 December to 6 January, on every page including the small brand mark. There are no other decorations
- Why: The owner wants the hat on the rider wherever the drawing appears. This replaces limiting it to the rider portal (D-037)
- Alternatives rejected: A season attribute set per layout

## D-046: One API route that calls the server actions

- Date: 2026-12-29
- Milestone: M6
- Decision: A server action becomes an endpoint by declaring `api: { method, path, summary }`. `actions/api.ts` reads the body and query from its zod schema and the allowed keys from its `roles`, and builds the OpenAPI file and docs from the same data. `actionHandler` throws when the API is the caller
- Why: The API can't drift from the web app, and an endpoint is added in one place
- Alternatives rejected: A route file per endpoint; a separate route table; hand-written query parsing

## D-047: The API uses the same field names as the app

- Date: 2026-12-29
- Milestone: M6
- Decision: Order fields are camelCase (`externalRef`). Lists are `{ data, next_cursor }`. Rate limits and idempotency are per key, and the rate limit is kept in memory
- Why: One set of schemas for both, and one server process for now
- Alternatives rejected: A second snake_case schema; a database-backed limiter

## D-048: API keys have no test or live marker

- Date: 2026-12-29
- Milestone: M6
- Decision: A key is `9jd_<prefix>_<secret>`
- Why: There is no test mode, so the marker says nothing
- Alternatives rejected: `9jd_<live|test>_...` from the build plan

## D-049: Find my order takes a random tracking code only

- Date: 2026-12-29
- Milestone: M5
- Decision: Each order gets an 8 character random code from the database. `/find` takes just that code. The text message includes it, and staff and merchants see it on the order
- Why: The owner wants one field. The order reference can't be that field because references run in sequence, which would let anyone read other customers' addresses
- Alternatives rejected: Reference and phone number (the build plan); reference alone

## D-050: The Telegram bot is skipped and staff alerts show on the board

- Date: 2026-12-29
- Milestone: M7
- Decision: M8 is not built. Alerts are stored on the order and shown as chips on the board and order page
- Why: The owner doesn't find the bot useful
- Alternatives rejected: Building the bot; queueing alerts for a channel nobody reads

## D-051: The sender runs inside the server in development

- Date: 2026-12-29
- Milestone: M7
- Decision: `instrumentation.ts` sends the queue every 5 seconds and raises alerts every 5 minutes in development. Elsewhere a scheduler calls `POST /api/cron/webhooks` and `/api/cron/alerts` with `CRON_SECRET`
- Why: No second terminal to run locally
- Alternatives rejected: A separate worker script

## D-052: Only what works today is shipped

- Date: 2026-12-29
- Milestone: M7
- Decision: No message queue page, customer texts, webhook mock mode or Telegram fields. Webhooks always go to the endpoint's own address, and their deliveries show on the developers page. `settlement.paid` returns with settlements. Replaces the mock and live modes of the plan
- Why: The owner wants the code small and easy to maintain
- Alternatives rejected: Keeping placeholders for providers that aren't chosen

## D-053: Webhook endpoints are https only

- Date: 2026-12-29
- Milestone: M7
- Decision: An endpoint must be an https address. The private address check is gone
- Why: One rule, checked once where the endpoint is saved
- Alternatives rejected: Allowing http; looking up the address before each delivery

## D-054: Google embeds for one address, Leaflet for many riders

- Date: 2026-12-29
- Milestone: M10
- Decision: Order and tracking pages keep the Google embed. The staff map uses Leaflet with OpenStreetMap tiles. A rider position is public for 10 minutes and on the staff map for 30
- Why: The embed shows one place and no custom pins
- Alternatives rejected: A paid map SDK

## D-055: No stock tracking

- Date: 2026-12-29
- Milestone: M11
- Decision: Products and stock movements are not built. Order items stay as free text
- Why: The owner doesn't need it
- Alternatives rejected: Keeping it hidden behind a flag

## D-056: Better Auth handles sign in

- Date: 2026-12-29
- Milestone: M12
- Decision: Better Auth owns sessions, password hashing and Google sign in, on our database. `accounts` is its user table. Public sign up is off and only an admin sets passwords. API keys and roles stay ours
- Why: Less security code to maintain
- Alternatives rejected: Keeping our sessions and sealed passwords. This also ends revealing a person's password, since only a hash is stored
