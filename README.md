# Prowider

## Windows 11 setup
1. Install Node.js 22 LTS, Git and VS Code.
2. Right-click the ZIP > Extract All. VS Code > File > Open Folder > the folder with `package.json`.
3. Terminal > New Terminal. Run all commands there.
4. `npm install`
5. supabase.com > New project (save the password) > Connect. Copy the Transaction pooler (6543) and Session pooler (5432) strings.
6. `copy .env.example .env` and fill in: DATABASE_URL (6543 string ending `?pgbouncer=true`), DIRECT_URL (5432 string), ADMIN_SECRET and WEBHOOK_SECRET (two long random strings).
7. `npx prisma generate`
8. `npm run deploy` (creates tables)
9. `npm run seed`
10. `npm run dev`

## Try it (http://localhost:3000)
- /request-service: submit, then repeat the same mobile and service (rejected).
- /dashboard: keep open in another tab; refreshes every 3 seconds.
- /test-tools: enter ADMIN_SECRET, then Generate 20, Payment success, Payment failure, Duplicate webhook, Invalid signature, Fail notifications, Retry notifications.

## Checks
`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. With the app running, in a second terminal: `npm run test:api`. **It deletes all leads and payments: test database only.**

## GitHub
Create an empty repo, then:

    git init
    git add .
    git commit -m "Prowider assignment"
    git branch -M main
    git remote add origin https://github.com/YOUR_NAME/prowider.git
    git push -u origin main

## Vercel
Add New > Project > import the repo. Add the four variables from `.env`, then Deploy (run steps 8 and 9 first).

## API
| Route | Auth | Input |
|---|---|---|
| POST /api/leads | public | name, mobile, city, serviceId, description; 201/400/409 |
| GET /api/dashboard | public | q, service, page (includes leads) |
| POST /api/subscribe | x-admin-secret | providerId |
| POST /api/webhook/payment-success | x-signature: hex HMAC-SHA256 of raw body | eventId, paymentId, status success/failed |
| POST /api/admin/retry | x-admin-secret | retries up to 50 pending leads |
| POST /api/test | x-admin-secret | action: generate, success, failed, duplicate, invalid, quotas, pending, toggle, notify, notifyFail; count, providerId |

## Design
- Models: Service, Provider, ProviderService, CustomerLead, LeadAssignment, ProviderMonthlyQuota (IST month), Subscription, Payment, PaymentEvent, Notification, AllocationLog.
- Unique: (mobile, serviceId), (leadId, providerId), eventId.
- Distribution: mandatory providers, then rotation from the last pick stored per service.
- Concurrency: one advisory transaction lock serialises allocation. Deadlock-free, but limits throughput.
- Webhooks: signature checked on the raw body; a succeeded payment cannot reset twice.

## Quota interpretation
10 is the limit per quota cycle. A cycle starts each calendar month, or on a verified payment (the assignment requires a reset to 10). So a paying provider can receive more than 10 in one month. If "10 per month" is meant as an absolute cap, this needs changing.

## Limitations
- Notifications are simulated (server log only).
- The dashboard is public and shows mobile numbers, for evaluation only.
- No rate limiting.
