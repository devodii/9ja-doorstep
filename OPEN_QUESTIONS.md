# Open questions

## Q-001: Is the delivery fee set per zone, per merchant, or negotiated per order?

- Milestone: M1
- Why it matters: It decides where the fee is stored and edited.
- Default I am building with: Per zone, nullable, editable per order by staff.
- Status: open

## Q-002: What are the actual fees per zone?

- Milestone: M9
- Why it matters: Settlements need a fee on every order.
- Default I am building with: All null in seed. Settlement blocks on orders with no fee.
- Status: open

## Q-003: Does 9ja Doorstep hold merchant stock at the office, and for which merchants?

- Milestone: M11
- Why it matters: It decides whether stock tracking is needed.
- Default I am building with: M11 behind a per-merchant flag, off.
- Status: open

## Q-004: How do riders hand over cash and how are riders paid?

- Milestone: M9
- Why it matters: It affects the cash sheet.
- Default I am building with: Read-only rider cash sheet, no handover workflow.
- Status: open

## Q-005: Do all riders have smartphones with data, and will they install Telegram?

- Milestone: M3
- Why it matters: It decides what must work without the bot.
- Default I am building with: Rider PWA is complete on its own, Telegram is additive.
- Status: Closed. The Telegram bot is not being built (D-050).

## Q-006: How do waybill orders work, who pays and when is it delivered?

- Milestone: M1
- Why it matters: Waybill orders may not fit the normal flow.
- Default I am building with: Reason code `waybill` on booked, delivered is set manually by staff.
- Status: open

## Q-007: Do merchants share riders and stock across branches?

- Milestone: M1
- Why it matters: It affects data scoping.
- Default I am building with: Merchants are global, orders and riders belong to a branch.
- Status: open

## Q-008: What should the recipient see when a delivery fails?

- Milestone: M5
- Why it matters: Reasons may be sensitive.
- Default I am building with: Neutral message, no reason.
- Status: open

## Q-009: Is there a real Telegram bot token and username for live testing?

- Milestone: M8
- Why it matters: Live mode cannot be checked without one.
- Default I am building with: Mock mode only until provided.
- Status: Closed. The Telegram bot is not being built (D-050).

## Q-010: What are the production domain and subdomains?

- Milestone: M2
- Why it matters: Host routing depends on it.
- Default I am building with: `ROOT_DOMAIN` env var with app, rider, merchant, track, api subdomains.
- Status: open

## Q-011: Should merchants be allowed to cancel after a rider has started?

- Milestone: M4
- Why it matters: It changes merchant permissions.
- Default I am building with: No.
- Status: open

## Q-012: What are branch operating hours outside the festive schedule?

- Milestone: M1
- Why it matters: Alerts depend on them.
- Default I am building with: 09:00 to 16:00, editable in settings.
- Status: open

## Q-013: Should recipients with phone numbers outside Nigeria be accepted?

- Milestone: M1
- Why it matters: It decides whether validation rejects other countries.
- Default I am building with: Any valid number is accepted, Nigeria is preselected.
- Status: open

## Q-014: Do all riders have an email address?

- Milestone: M2
- Why it matters: Riders can't sign in without one now that sign in is by email.
- Default I am building with: Every account has an email, set by the admin who creates it.
- Status: open

## Q-015: Which Google OAuth client should production use?

- Milestone: M2
- Why it matters: Google sign in needs a client id, secret and allowed redirect address.
- Default I am building with: The button shows, and says it is not set up until `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set.
- Status: open

## Q-016: Who creates merchant logins?

- Milestone: M4
- Why it matters: Merchants need accounts before their portal is useful, and the People page only manages staff and riders.
- Default I am building with: An admin adds the merchant's login from the merchant in Settings.
- Status: built this way

## Q-017: Google Maps API key

- Milestone: M3
- Why it matters: Accurate arrival times need a key with the Routes API and billing switched on. Delivery addresses and rider positions are sent to Google
- Default I am building with: No key, so a rough estimate, and none when OpenStreetMap cannot find the address
- Status: open
