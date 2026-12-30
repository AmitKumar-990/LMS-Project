# Get-Skillz LMS

[Roadmap branch setup, acceptance checks and optional integrations](docs/ROADMAP-TESTING.md)

[![LMS checks](https://github.com/AmitKumar-990/LMS-Project/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/AmitKumar-990/LMS-Project/actions/workflows/ci.yml)

Get-Skillz is a learning management system for publishing courses, teaching students, and tracking learning progress. Instructors can offer free or paid courses, build a question bank, and review assignments. Students can resume lessons across devices, take timed assessments, and print completion certificates.

[Quick start](#quick-start) · [First course](#publish-your-first-course) · [Configuration](#configuration) · [Tests](#tests-and-build) · [Troubleshooting](#troubleshooting) · [Deployment](#deployment-and-upgrades)

## Product tour

| Student profile | Saved courses |
| --- | --- |
| [![Profile with personal details, security and assessment history](docs/screenshots/profile.png)](docs/screenshots/profile.png) | [![Searchable wishlist with course prices and links](docs/screenshots/wishlist.png)](docs/screenshots/wishlist.png) |
| **Lesson editor** | **Course settings** |
| [![Chapter description, transcript, preview and media controls](docs/screenshots/lessons.png)](docs/screenshots/lessons.png) | [![Course visibility, level and assessment settings](docs/screenshots/settings.png)](docs/screenshots/settings.png) |

Screenshots use sample accounts and courses. Select an image to view it at full size.

| Role | What you can do | Where to start |
| --- | --- | --- |
| Student | Search by topic, instructor, level or price. Save courses, enroll, bookmark videos, take notes, submit work and review results. | `/ExploreCourses`, `/my-courses`, `/profile` |
| Instructor | Create lessons, upload videos and PDFs, set previews, offer discounts, publish assignments and track enrollments and sales. | `/instructor/dashboard`, `/instructor/my-courses` |
| Administrator | Approve instructors, manage accounts, moderate courses and reviews, handle reports, issue refunds and inspect the activity log. | `/admin` |

## Quick start

Use **Node.js 24**, npm, Git and a running **MongoDB 7** instance. These versions match the [GitHub Actions workflow](.github/workflows/ci.yml). Run the commands from the repository root after cloning.

### 1. Install both applications

```sh
git clone https://github.com/AmitKumar-990/LMS-Project.git
cd LMS-Project
npm ci --prefix backend
npm ci --prefix user
```

### 2. Create local configuration files

The following command works in PowerShell, Bash and Command Prompt. It preserves existing environment files.

```sh
node -e "const fs=require('node:fs'); for(const dir of ['backend','user']) { const file=dir+'/.env'; if(!fs.existsSync(file)) fs.copyFileSync(file+'.example',file) }"
```

Generate a signing secret locally.

```sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Paste the output after `JWT_SECRET=` in `backend/.env`. Run the command a second time and use the new, independent value for `VERIFICATION_KEY=`. If MongoDB runs elsewhere, change `MONGO_URI` there too. Keep secrets out of Git and the browser bundle.

### 3. Start the API and client

In one terminal, start the API after MongoDB is running.

```sh
npm start --prefix backend
```

In a second terminal, run the frontend from the same repository root.

```sh
npm run dev --prefix user
```

Open [Get-Skillz](http://localhost:5173/) and [register an account](http://localhost:5173/register). The [API health check](http://localhost:5000/health) should return `{"ok":true}`.

**No external service keys yet?** Email and password registration, sign-in, profile editing and the [automated test suite](#tests-and-build) work locally. A fresh database starts with an empty catalog. Creating a course in the browser requires Cloudinary for the mandatory thumbnail.

## Publish your first course

1. Configure Cloudinary, restart the API, and sign in as an [approved instructor](#instructor-verification).
2. Open **Add Course**, enter a title and description, upload a thumbnail, and set the price to **₹0** to try enrollment without Stripe.
3. In **My Courses**, open **Manage Course → Chapters**. Add a lesson and optionally attach a video, PDF or transcript. Enable **Free preview** only for material visitors may see before enrollment.
4. In **Settings**, open **Students & assignments** and add a multiple-choice question. A teacher-authored question bank lets you test grading without a Gemini key.
5. Course creation and chapter changes automatically enter review. In **Admin → Courses → Show pending only**, open **Review submission**. Inspect the course and each chapter, then **Approve and publish** or **Request changes** with a reason. Approval requires at least one chapter.
6. Sign in as a student, enroll and mark each lesson complete. Open **My Learning → View certificate** or **Profile → Certificates** to print or save a verified PDF. The final assessment is optional.

### How the numbers work

- **Progress** counts distinct completed lessons in the current course. The player saves playback positions separately.
- **Unique students** counts each learner once across an instructor's courses. **Active enrollments** counts each active student–course pair. One learner enrolled in two courses adds one student and two enrollments.
- **Net sales** uses recorded successful payments minus refunds, before fees. Free enrollments contribute no revenue. The seven-day charts use UTC calendar days.

## Configuration

Use [backend/.env.example](backend/.env.example) and [user/.env.example](user/.env.example) as the source of truth. Restart the affected process after editing its environment.

| File | Variable | Purpose |
| --- | --- | --- |
| `backend/.env` | `MONGO_URI` | Defaults in the template to `mongodb://127.0.0.1:27017/getskillz`. |
| `backend/.env` | `JWT_SECRET` | Required private signing secret. Use a different value in each environment. |
| `backend/.env` | `PORT` | API port, normally `5000`. |
| `backend/.env` | `CLIENT_URL` | Browser origin for CORS, redirects and email links. Default local value is `http://localhost:5173`. |
| `backend/.env` | `VERIFICATION_KEY` | Private 64-character hexadecimal key for credential encryption. Submissions and document viewing require this key. |
| `user/.env` | `VITE_API_URL` | Public API origin, normally `http://localhost:5000`. The client appends `/api`. |

Use origins without trailing slashes. Everything prefixed with `VITE_` can be read by the browser.

### Optional integrations

All credentials below belong in `backend/.env`.

| Feature | Variables | Setup notes |
| --- | --- | --- |
| Cloudinary media | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Public thumbnails and promotional videos. New lesson media uses authenticated uploads and two-hour links. Limits are 95 MiB for video and 10 MiB for PDFs and thumbnails. |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Register the exact local redirect URI `http://localhost:5000/api/google/callback` in your OAuth web client. |
| Password reset | `EMAIL_USER`, `EMAIL_PASS` | The mailer uses Gmail SMTP. Use an app password for the sending account. |
| Gemini assessments | `GEMINI_API_KEY`, `GEMINI_MODEL` | The API uses up to 25 instructor questions first. With an empty bank, it requests 25 questions from Gemini using course and lesson material. Only send content you have permission to share. |
| Stripe Checkout | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Use test credentials during development. Checkout charges in INR and enables invoice creation. |

### Test a paid enrollment

Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), sign in to your test environment and keep the listener running.

```sh
stripe login
stripe listen --events checkout.session.completed,charge.refunded --forward-to http://localhost:5000/api/payments/webhook
```

Copy the listener's signing secret into `STRIPE_WEBHOOK_SECRET`, set the corresponding test-mode secret key, and restart the API. Buy a paid course through the app using a [Stripe test card](https://docs.stripe.com/testing). This creates the course and student metadata the webhook expects.

The API verifies the webhook signature and payment details, records the payment and grants access. The return page checks that specific checkout session. A full refund revokes access unless another successful payment exists for that enrollment. Partial refunds reduce reported revenue.

**Reconciling older payments** — Stripe sends INR amounts in paise (49,900 paise = ₹499). New Checkout records store rupees with `amountUnit` set to `rupees`. For untagged records, reports check the saved Stripe amount first, then assume rupees for Checkout sessions. Other records are shown as estimated paise. Verify these against the Stripe payment intent before refunding or relying on totals. After verification, set `amountUnit` to `paise` or `rupees` to describe the stored amount. The `refunded` field uses rupees.

### Administrator access

Public registration creates a student account. Selecting Instructor starts an application. To create the first administrator, register an account, verify its identity, then use a trusted MongoDB administration tool to set that user's `role` to `admin`. Sign in again and open `/admin`. Use **Applications** to review teaching credentials.

## Instructor verification

1. Choose **Instructor** during registration, then sign in. Existing students can open **Profile → Apply to teach**. Teaching tools require an approved instructor account even if the previous REQUIRE_APPROVAL setting is false. Existing approved instructors retain access. Existing unapproved instructors must apply. Previously published courses remain available.
2. Use your real name and submit one JPEG or PNG of an original degree, teaching certificate or professional credential (5 MB and 20 megapixels maximum). Redact unrelated personal information. Never send a government ID. For testing, use a fictional credential.
3. Open **Admin → Applications** at `/admin?view=applications`. Search by name, email or credential. Pending applications appear oldest first. Use zoom and rotate to inspect the document. Approved and Rejected show the latest status per applicant, reviewer and decision date. Resubmission returns that applicant to Pending. Compare the name and qualification with a reliable source such as the issuer's verification service. A file upload alone cannot establish authenticity. Confirm approval or provide a reason for rejection. Applicants can withdraw while pending and reapply after rejection.
4. Approval invalidates existing sessions. Sign in again to use the instructor dashboard. Course and chapter review is mandatory. The seven-working-day notice is a review target. Only admin approval publishes content.

Students keep the approved version during review. Saving an edit resubmits the entire course and invalidates any open review. Instructors can read feedback in the editor and resubmit via **Settings → Submit for team review**. Use this option for pending courses created before the review queue was introduced.

**Data handling.** Use HTTPS and restrict admin accounts. The API validates and re-encodes the image, removes metadata and encrypts it in MongoDB using AES-256-GCM. Keep VERIFICATION_KEY outside Git, separate from JWT_SECRET and stable across replicas and restarts. Clear pending reviews before changing the key. Only administrators can retrieve a pending image. Decisions and withdrawals delete it from active storage. After 30 days, access expires and a cleanup job removes expired uploads on startup and hourly. Account and review metadata remain. Plan backup retention and privacy disclosures before accepting real documents.

## Code map

The React client uses Vite, Tailwind CSS, React Router, Axios and Recharts. The Express 5 API uses Mongoose for MongoDB, Passport for Google sign-in and JWTs for authenticated requests.

| Location | Responsibility |
| --- | --- |
| [user/src/routes/AppRouter.jsx](user/src/routes/AppRouter.jsx) | Page routes, lazy loading and navigation guards |
| [user/src/Pages](user/src/Pages) | Student, instructor and administration screens |
| [user/src/component/editor](user/src/component/editor) | Lesson editing, media uploads, course settings and coupons |
| [user/src/axiosInstance.js](user/src/axiosInstance.js) | API origin, authentication headers and expired sessions |
| [backend/server.js](backend/server.js) | Database startup, middleware and route registration |
| [backend/routes](backend/routes) and [controllers](backend/controllers) | HTTP endpoints, checkout, analytics and grading |
| [backend/models](backend/models) | MongoDB schemas and indexes |
| [backend/services/access.js](backend/services/access.js) | Catalog visibility, enrollment checks and progress calculation |

## Tests and build

Run the following commands from the repository root.

```sh
npm test --prefix backend
npm test --prefix user
npm run lint --prefix user
npm run build --prefix user
```

**The MongoDB integration test is skipped unless you set `TEST_MONGO_URI`.** Use a disposable local MongoDB instance. The test creates and drops a randomly named database.

Bash or Zsh

```sh
TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test --prefix backend
```

PowerShell

```powershell
$env:TEST_MONGO_URI = "mongodb://127.0.0.1:27017"
npm test --prefix backend
Remove-Item Env:TEST_MONGO_URI
```

The [API tests](backend/test/lms.test.js) exercise enrollment, progress, grading, wishlist updates, analytics and locally signed Stripe events. The [client test](user/tests/client.test.js) checks session headers and logout. GitHub Actions runs these checks, lint and the production build on pushes and pull requests. Live provider verification remains a separate step.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| API fails to start | Confirm MongoDB is reachable and `MONGO_URI`, `JWT_SECRET` and `CLIENT_URL` are set in `backend/.env`. |
| Browser requests fail or hit `/api/api` | Match `CLIENT_URL` to the exact Vite origin. Remove `/api` from `VITE_API_URL` and restart Vite. |
| A course is missing from Explore | Check publication, instructor approval, lesson count and active catalog filters. |
| Payment confirmation stays pending | Check webhook delivery, signing secret and API logs before retrying payment. |
| Final assessment is unavailable | Complete every current lesson, then verify the instructor question bank or Gemini configuration. |
| A lesson link expires | Reload the course to request fresh media links. Confirm the asset still exists in Cloudinary. |

## Deployment and upgrades

- Build the frontend with the production API origin and serve `user/dist` over HTTPS. Configure the web host to return `index.html` for client-side routes such as `/profile`.
- Run the API separately with `npm start --prefix backend`. Configure production origins, OAuth redirects and the Stripe webhook endpoint. Verify provider settings, invoice costs, payment minimums, media playback and reset email delivery.
- **Before upgrading existing data**, back up MongoDB and rehearse on staging. Older courses with no status are treated as published. Review their visibility and check for courses with no lessons.
- Reconcile duplicate payments, reviews and wishlist entries before creating unique indexes. Replace an older nonunique payment-intent index only after reconciliation. Review historical receipts and pending checkout sessions because the current webhook expects Checkout Session metadata.
- Migrate any standalone legacy `Content` documents and re-upload old public lesson media as protected assets. Retire the old URLs at the provider. Request fresh password-reset links after upgrading.
- Configure monitoring, webhook retry alerts and backups separately. The included workflow validates changes and does not deploy the application.
