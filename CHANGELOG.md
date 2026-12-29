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
- Server actions on `actionHandler`, REST routes on `apiHandler`, with the first two order endpoints.
- Phone input with a country picker, combobox and radio cards.
- Seed with one branch, 40 zones, two merchants, five riders and 40 orders.
