# Testing the LMS roadmap branch

Use a disposable database with separate test credentials. Never point a test checkout, payout, refund or asset cleanup at production.

## Quick start

```sh
git fetch origin
git switch improvements/lms-roadmap
git pull --ff-only
npm ci --prefix backend
npm ci --prefix user
```

Follow the README for local startup. Use the existing ports 5173 and 5000. Restart both processes after changing environment variables.

For a separate Docker sandbox set a random JWT_SECRET in your shell and run `docker compose up --build`. Open http://localhost:8080. The API uses localhost port 5000. Compose keeps MongoDB in a dedicated volume and exposes only the web and API ports on loopback. External services are disabled in this sandbox. Stop it with `docker compose down`.

## Acceptance checks

1. Register separate instructor and student accounts. Submit a fictional credential for the instructor and approve it with the administrator account described below. Set up a test administrator as described in the README. Check that students cannot open admin data. In Administration, search accounts, switch sections, collapse the sidebar and test pagination with over 25 records.
2. Add a course and lesson. Enable REQUIRE_COURSE_REVIEW=true on the API to send new publication requests to Pending. Publish from Admin → Courses. Instructor approval is mandatory. Set VERIFICATION_KEY and review the test application under Admin → Applications before creating a course. Review applies at publication. Changes to already published material do not create a separate revision.
3. Enroll in a free course. Start a lesson, pause, reload and verify resume. Check streaks in My Learning. Progress counts current lessons. An assessment requires all lessons. Complete all lessons and open the certificate from My Learning or Profile. Print it and verify the link in a private window. Assessments are optional. Existing recorded completions use their original date and current names at first retrieval. Verification exposes the learner name, title and date to link holders.
4. In the course community, schedule a future Meet, Zoom or Jitsi link. Check it from the enrolled learner account. Video conferencing runs on the meeting provider. Post an assignment, submit work and check student activity. Test suggestions with another published course in the same category.
5. Upload a small photo in Profile. Check the navbar, dark theme, navigation labels, keyboard focus, course sorting, transaction history and 7/30/90 day charts. Some legacy pages still use their original styles and dialogs.
6. For Stripe test mode, follow the README webhook instructions. Add two paid courses via the buy screen, then open /cart. The cart supports 2–8 courses per bundle with a single Stripe checkout. Single items use regular checkout. Coupons and Connect courses use individual checkout. Server prices are authoritative. Checkout locks expire after 32 minutes if abandoned or unavailable. Confirm that a second tab cannot start another checkout. Check /transactions and /admin?view=payments. A bundle has one invoice and a receipt per allocation. Admin refunds apply to the whole remaining order. External partial refunds allocate in course ID order. Test with disposable data.
7. In production builds, check the manifest, install behavior and offline fallback. Only static assets are cached by the service worker. Studying and private content require connectivity.

## Optional integrations

| Setting | Behavior |
| --- | --- |
| ENABLE_TUTOR=true, GEMINI_API_KEY and frontend VITE_ENABLE_TUTOR=true | Enables the AI tutor for enrolled students. Sends lesson text and questions to Gemini. Review consent and provider terms before enabling. Quizzes use the existing question bank or Gemini. |
| TUTOR_PRICE_ID | Optional Stripe recurring price for tutor access only. Configure the Stripe billing portal, subscription currency and cancellation policy in test mode. Keep this unset for a free tutor. Subscription income stays in Stripe, separate from course sales. |
| CONNECT_ACCOUNTS_JSON and COMMISSION_BPS | Server-only JSON mapping instructor Mongo IDs to verified Stripe connected account IDs and commission in basis points. Individual checkouts route funds automatically. Stripe controls bank payout schedules. Recent INR payouts appear on Profile. Verify regional availability, fee liability and refund reversals in Stripe before deployment. No automatic account onboarding. |
| EMAIL_USER and EMAIL_PASS | Enrollment notices and password recovery. COURSE_EMAILS=true additionally sends announcements, assignments and class updates. EMAIL_RECEIPTS=true passes the buyer email to Checkout. Turn on successful payment receipts in Stripe. Delivery uses best-effort sending without an outbox. |
| ERROR_WEBHOOK_URL | Optional HTTPS destination for sanitized server error events, throttled to one per minute per process. Logs use request IDs. Set up alerts and retention in the receiving service. |

## Operations

- Use separate API runtime environments for development, staging and production. Set different MONGO_URI, JWT_SECRET, CLIENT_URL and provider keys. Build the frontend separately with the matching VITE_API_URL. Keep staging on test keys. The supplied Compose file is for local testing.
- From backend, run `node scripts/reconcile.js` for a read-only comparison with Stripe payment intents. Review manual matches and back up first. Adding `--apply` writes confirmed amount units only, preserving stored amounts.
- Run `node scripts/assets.js` from backend to inventory authenticated LMS assets, missing references and older public links. Re-upload public lessons as authenticated media and invalidate old public URLs separately. Inspect every reference before setting REMOVE_ASSET to one confirmed orphan ID. Removal skips files newer than seven days and is irreversible.
- Use MongoDB Database Tools and a private encrypted backup volume. Configure MONGO_URI and BACKUP_DIR in a protected scheduler environment. Adapt ops/backup.cron to the checkout location. Test restore into a disposable database with mongorestore before relying on the schedule. Configure retention and offsite replication separately. Media needs separate backups.
- Import the API's /openapi.json into Swagger Editor for core workflows. The spec covers selected endpoints. Sign-in throttling is per process. Coordinate limits at the gateway for multiple instances. Admin sections use server pagination. The existing account ledger still loads full history before displaying batches.
- Run the README tests with TEST_MONGO_URI. The GitHub workflow also runs ops/browser_test.py using Chrome, Python Playwright and axe-core. It creates a disposable student and checks login, layout and selected accessibility rules. Review real devices, provider dashboards and restore results before release.
