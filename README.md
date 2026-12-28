# GetSkillz LMS

React/Vite client and Express 5 API with MongoDB. Use Node 24 and MongoDB 7. Install from the repository root.

```sh
npm ci --prefix backend
npm ci --prefix user
cp backend/.env.example backend/.env
cp user/.env.example user/.env
```

Set a long random JWT_SECRET and your MongoDB URI. Start MongoDB, run `npm start --prefix backend`, then run `npm run dev --prefix user` in a second terminal. Check /health on port 5000. Open http://localhost:5173. Use origins without trailing slashes. VITE_API_URL excludes /api. Serve user/dist with SPA fallback to index.html and HTTPS in production.

## Course workflow

Register an instructor. Create a draft, add chapters and assign section names. Each chapter is a lesson with optional transcript, PDF, video and preview. Settings controls publication, languages, difficulty, assessment criteria, discounts, and the course community. Archiving preserves existing students' access. Set REQUIRE_APPROVAL=true to require instructor approval before publication. Provision the first admin by assigning the admin role to a verified user through your trusted MongoDB administration console. Sign in again and visit /admin. Administrative changes are logged.

Students can enroll for free or pay through hosted Stripe Checkout. The course community supports assignments, submissions, feedback, discussion, private notes, bookmarks and in-app reminders. See /profile for announcements, receipts, results and printable certificates. The assessment uses up to 25 teacher-authored questions if present. Otherwise, it sends course objectives and lesson content to Gemini. Only include material approved for that use. Expired attempts can be restarted.

## Service configuration

- Google needs an OAuth web client using the callback URL from backend/.env.example. Gmail SMTP uses EMAIL_USER and an app password for reset messages.
- Cloudinary stores public thumbnails and promos. New lesson media uses authenticated uploads and two-hour download links. Confirm authenticated delivery, PDF settings and video playback with your account. Upload limits are 95 MiB for video and 10 MiB otherwise.
- Use Stripe test mode first. Send checkout.session.completed and charge.refunded to POST /api/payments/webhook with the matching signing secret. Prices are INR. Stripe invoices are enabled and may carry fees. Full refunds revoke enrollment unless another successful payment exists. Partial refunds reduce revenue. Verify provider minimum amounts after discounts. Only process refunds from an authorized admin account.
- Set GEMINI_API_KEY for AI generation. No AI key is needed for an instructor question bank. Service credentials belong only on the server.

## Existing installations

Back up and rehearse on staging first. Courses missing status are treated as published. Courses without lessons are excluded from discovery and new checkout until a lesson is added. Review legacy publications and enrollment records against actual receipts. Legacy public media URLs must be re-uploaded as protected assets and retired at the provider. This code does not migrate historical Cloudinary files, standalone Content documents or reconstruct missing transactions. Reconcile duplicates before creating unique review, wishlist and payment indexes. Replace any old nonunique stripePaymentIntentId index with a unique one after reconciliation. Finish or reconcile old checkout sessions before cutover because the new webhook uses Checkout Session metadata. Request fresh reset links after upgrading.

## Verification

```sh
TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test --prefix backend
npm test --prefix user
npm run lint --prefix user
npm run build --prefix user
```

Use a disposable local MongoDB server. The integration test creates and removes a randomly named test database. Without TEST_MONGO_URI only unit tests run. The integration test uses locally generated Stripe events and a teacher question bank. Before launch, exercise real provider sandboxes, monitor request failures and webhook retries, and verify backups. No production deployment or external monitoring account is configured.
