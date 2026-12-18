# KIMZ Agrimarket — Supabase integration milestone 1

This is an updated copy of the supplied static HTML/CSS/JavaScript project.

## What is connected

- `supabase-client.js`: initializes the Supabase browser client using the project URL and public publishable key.
- `account-auth.js`: connects the existing account form to Supabase email/password registration and sign-in. Registration metadata includes the selected customer/farmer/transporter role.
- `marketplace-live.js`: loads active products and active categories from Supabase and renders live marketplace cards.
- The database signup trigger creates a profile and wallet, and creates a pending farmer/transporter profile for those account types.

## Important security notes

- The publishable key in `supabase-client.js` is intended to be public in a browser. It is not a secret.
- Never put a Supabase `service_role` key, secret API key, database password, payment-provider secret, or webhook secret in this folder or any browser JavaScript.
- Access is controlled by the database grants and Row Level Security policies.
- Farmer listings only appear publicly when they are active and the farmer is approved.
- This milestone does not implement checkout, real payment collection, payouts, wallet transfers, order creation, or admin review actions.

## Before testing email registration

In Supabase Dashboard, open Authentication → URL Configuration. Set the Site URL to the URL where this website is hosted, and add that same origin (and any local development origin you use) to Redirect URLs. Do not use a `file://` URL as a production redirect. The app needs to be served from a website origin for reliable authentication redirects.

## Files

Existing HTML pages and the original design files are retained. New browser integration files:
- `supabase-client.js`
- `account-auth.js`
- `marketplace-live.js`

## Current database state

The connected Supabase project has 18 public tables, RLS enabled on all 18, 40 policies, eight active categories, and a signup trigger. No customer/farmer/transporter accounts or live products have been created as part of this integration.

## Live dashboard connection (December 2026)

The farmer, customer and transporter dashboards now load their own live records from Supabase using the signed-in user's session and existing Row Level Security policies. This phase is read-only: it does not create orders, change delivery statuses, move wallet balances, submit payouts, approve farmers, or moderate products.

The admin page verifies that the signed-in profile has the `admin` role. Its operational data and moderation controls remain disabled until dedicated administrator-only database policies and secure server-side operations are deployed. Do not change a user's role in browser code or expose a service-role/secret key.

All dashboard pages require an internet connection to load Supabase and must be served from an HTTP(S) website origin. Opening the HTML directly as a `file://` page is not a production deployment method.

## Farmer product publishing and stock management (December 2026)

- `farmer-products.js` replaces the old browser-only product preview with live Supabase product/category loading, product submission, stock quantity updates, and deletion of draft/rejected listings.
- Product submissions are saved with `pending_review`; they do not become publicly visible until a separately authorised KIMZ administrator approves them.
- Product publishing and stock editing are disabled until the farmer profile has `verification_status = 'approved'`.
- The connected database was granted `INSERT` and `UPDATE` privileges on `public.products` for the `authenticated` role. Existing Row Level Security policies still restrict product creation and updates to the signed-in farmer and an approved farmer profile. The public listing policy continues to require `status = 'active'` and an approved farmer.
- Farmer product photographs upload to a private Supabase Storage bucket (`product-images`), with a maximum of five JPEG/PNG/WebP images at 5 MB each. Object paths are scoped to the signed-in farmer and product. Marketplace images are served through short-lived signed URLs only when the product is active.
- Administrator review/approval, product image storage, customer checkout, order creation, payment verification and wallet settlement are not implemented in this milestone.

## Administrator command centre (December 2026)

- `admin-console.js` replaces the demonstration admin dashboard with live Supabase data for farmer applications, product listings and a read-only account directory.
- Farmer applications can be moved to under review, approved, rejected or suspended. Rejection/suspension requires an administrator-entered reason.
- Product listings can be approved, rejected, suspended or returned to the review queue. A listing can only be approved when its farmer is approved.
- Suspending, rejecting or moving a farmer out of approved status automatically suspends that farmer's currently active products. Those listings must be reviewed again before publication.
- Admin authorization is checked in the database using the non-exposed helper `private.is_kimz_admin()` and administrator-only Row Level Security policies on profiles, farmer profiles and products. Moderation changes are direct authenticated database updates governed by those policies.
- Admin data reads use administrator-only RLS policies. The browser contains no service-role key or secret.
- Farmer product inserts are restricted by RLS to `pending_review`. Farmer product updates cannot set a listing to `active`; only the administrator moderation function can publish it.
- The account directory is read-only. Changing roles or disabling accounts is not exposed in this browser release.
- The first administrator account `caesarsydney7@gmail.com` has been provisioned as an active `admin` profile. Never add admin promotion to public signup or browser JavaScript.
- This milestone does not implement admin audit history, identity-document review, transporter approval, order management, payments, wallet settlement or payouts.

### First administrator account

The first administrator profile has been provisioned for `caesarsydney7@gmail.com`. Keep administrator credentials private. Never add admin promotion to public signup or browser JavaScript, and never share an account password or secret key.

## Product photography and private Storage (December 2026)

- Added multi-image upload to the farmer product form. It accepts up to five JPEG, PNG or WebP files, each no larger than 5 MB.
- Product images are stored in the private `product-images` bucket. Storage policies require an approved farmer, the farmer's own user folder, and a product owned by that farmer.
- Public marketplace cards request short-lived signed image URLs only for active product listings. A private bucket prevents direct public access to images for products still awaiting moderation.
- Product image metadata is stored in `public.product_images`; authenticated insert is granted and the existing owner RLS policy controls which rows a farmer can add.
- This upload flow has passed JavaScript syntax and archive checks. A real end-to-end upload still needs an approved farmer account and actual image files.


## Customer ordering and checkout (December 2026)

- Live marketplace product cards add product IDs to the cart; old sample/demo products are not orderable.
- Checkout requires an authenticated active customer and a saved delivery address. Addresses are stored under the signed-in customer's account.
- The `public.create_kimz_order` RPC (SECURITY DEFINER, fixed empty search path, explicit `auth.uid()`/customer-role checks, executable only by `authenticated`) verifies the signed-in customer, address ownership, active product status, approved farmer status, minimum quantities and available stock. It locks product rows to prevent overselling, recalculates prices from the database, creates order and order-item snapshots, decrements stock, and creates a delivery record.
- Checkout requests are idempotent per customer using a unique checkout key.
- Product subtotal is split 20% KIMZ / 80% farmer. Delivery is kept separate and currently set to UGX 0 until an actual quote/dispatch fee is confirmed.
- Orders are created with `pending_payment`. No mobile-money, card, bank or wallet payment is collected or marked as paid. A payment provider and secure server-side integration are still required.
- Test end-to-end only after a customer account has at least one saved address and the marketplace contains active products from approved farmers.

## KIMZ Financial Engine (TEST release)

This release adds the financial foundation and customer/farmer/admin screens.

### Customer payments and wallet
- Customer deposits are initiated by the `initiate-kimz-wallet-deposit` Edge Function.
- The function accepts MTN Mobile Money and Airtel Money only, in IntesaPay TEST mode.
- Deposits are credited only by the signed IntesaPay webhook after the webhook handler independently checks the payment with IntesaPay.
- The customer receives the full deposited amount. KIMZ records the 3% collection fee as its own payment-processing expense; it is not deducted from the customer deposit or farmer allocation.
- Customers can use their wallet to pay a pending order through `pay_kimz_order_from_wallet`.
- Direct order collection continues through `initiate-intesapay-payment` and the same webhook finalisation path.

### Marketplace allocation
- KIMZ commission is 20% of product subtotal only.
- Farmer allocation is 80% of product subtotal.
- Farmer earnings are held in `wallets.pending_balance` until the order status becomes `delivered`; the database trigger then moves them into the farmer's available `wallets.balance`.
- Delivery fees are separate and are currently zero/unquoted in checkout. Do not launch paid deliveries until delivery pricing is implemented.
- A private journal records the balanced accounting entries. It is not exposed to browser clients.

### Farmer payouts
- Approved farmers can request a payout of at least UGX 5,000.
- The requested amount is reserved from the farmer's available balance immediately.
- Admins can reject (which returns the funds) or mark a payout paid after entering a confirmed external provider/bank reference.
- IntesaPay's API-key payout flow is not enabled for this account. Execute payouts in the IntesaPay console/bank first; only then mark them paid in the KIMZ admin console.

### Important limits before commercial launch
- IntesaPay is locked to TEST mode. Do not change the base URL or secrets to LIVE until end-to-end sandbox testing, KYC, merchant agreement and production review are complete.
- Visa/Mastercard checkout is not connected in this release; only MTN and Airtel mobile-money collection is wired.
- Customer wallet withdrawals and external refunds/reversals are not implemented. Do not promise these features yet.
- Pending orders without a payment attempt have a 30-minute expiry RPC (`expire_stale_kimz_orders`), but a scheduled job has not yet been configured. Pending provider payments must be reconciled with IntesaPay before stock is released.
- Delivery pricing is not implemented; checkout currently uses UGX 0 delivery.
- Edge Function deployment and database permissions were verified, but no real sandbox payment was initiated in this release. Webhook signature/payload assumptions and provider runtime behaviour still require a controlled sandbox test.

### Edge Functions
- `initiate-intesapay-payment` — direct order collection (MTN/Airtel).
- `initiate-kimz-wallet-deposit` — customer wallet top-ups (MTN/Airtel).
- `intesapay-webhook` — signature validation, provider status lookup and secure finalisation.

### Database RPCs
- `pay_kimz_order_from_wallet` — atomically debits customer wallet and allocates 80/20.
- `request_kimz_farmer_payout` — reserves farmer funds and records payout request.
- `admin_process_kimz_payout` — admin-only payout approval/rejection.
- `release_kimz_farmer_earnings` — manual release helper; delivered-order trigger also releases automatically.
- `expire_stale_kimz_orders` — service-role-only cleanup helper for eligible abandoned orders.

## Refund requests and payment reversals

The database now includes `public.refund_requests`, `public.request_kimz_refund(uuid,text)`, and `public.admin_process_kimz_refund(uuid,text,text)`.

- Customers can request a full refund from eligible orders in the customer dashboard.
- Administrators review requests in the new **Refund requests** section.
- Approval credits the full order amount to the customer's KIMZ wallet, reverses the 80% farmer allocation from pending earnings, reverses the 20% KIMZ commission, restores product stock, cancels an unassigned delivery, and marks the order refunded.
- Duplicate decisions are idempotent. Direct browser INSERT/UPDATE access to refund requests is not granted; RLS restricts reads to the customer and administrators.
- Automatic approval is intentionally limited to pre-dispatch orders with zero delivery fee and farmer earnings still fully pending. If delivery has progressed, earnings have been released, or delivery fees are present, the function blocks automatic processing for manual reconciliation.
- This is a **KIMZ wallet-credit refund**, not an automatic reversal to MTN/Airtel/Visa/Mastercard. IntesaPay's external refund endpoint and provider-side execution have not been integrated. Do not tell a customer that money has returned to their original payment source based only on a wallet credit.
- Failed/cancelled IntesaPay collection events continue to be verified by the webhook and handled by `finalize_intesapay_payment`, which cancels eligible pending orders and restores stock once. Late or conflicting provider events are blocked for manual reconciliation.

The current database contains no marketplace orders, so the refund path has been structurally/security checked but not exercised against a real order. Keep IntesaPay in TEST mode until a controlled test order and refund can be completed end to end.


## Controlled pilot launch notes (18 December 2026)

- IntesaPay Edge Functions remain hard-locked to the TEST environment. Do not accept or advertise real-money payments until IntesaPay LIVE credentials, merchant approval, settlement account and webhook are configured and verified.
- Checkout now requires customers to acknowledge both the TEST payment environment and that delivery is separately confirmed. The displayed checkout total is product value only; delivery is not included. Never collect delivery funds to a personal number.
- Independent transporter delivery assignments are administered from Admin → Delivery operations. Only paid orders and active, approved transporter accounts can be assigned.
- Transporter accounts submit business, vehicle registration and service-area details through a guarded server-side RPC; submission always returns the account to pending review (unless suspended). They cannot create or edit their own verification status. Admin approval is required.
- Assigned transporters update delivery through their dashboard in this order: Assigned → Picked up → In transit → Delivered. Marking delivered updates the order and releases eligible farmer earnings through the existing database trigger.
- KIMZ fleet dispatch is still manually coordinated; in-portal driver assignment/tracking is not enabled for KIMZ fleet orders.
- Transporter payouts remain manual/off-platform. Admin records a payout as paid only after the actual transfer is confirmed.
- Refunds remain KIMZ-wallet credits only for eligible pre-dispatch orders; external IntesaPay refunds are not integrated.
- This package is a controlled pilot build, not a declaration of production readiness. Complete live-provider verification, delivery fee collection, external refunds/payouts and a real end-to-end production test before unrestricted public trading.
