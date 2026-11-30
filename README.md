# Mailman

Write a customized digital letter, seal it in an envelope, and send it as a private link
(with an optional passcode). The recipient opens the flap, slides the letter out and unfolds it.

**Stack:** Next.js (App Router) · TypeScript · Prisma 7 + PostgreSQL · custom CSS (no UI kit) · Google OAuth (senders)

## 1. Requirements
- Node 20.9+ (`nvm install --lts`)
- A PostgreSQL database. No sudo needed: create a free one at https://neon.com and copy the **direct** (non-pooled) connection string.

## 2. First run
```bash
npm install
cp .env.example .env          # then fill it in (see below)
npx prisma migrate dev --name init
npm run db:generate
npm run db:seed
npm run dev                   # http://localhost:3000
```
`.env` needs: `DATABASE_URL`, `SESSION_SECRET` (`openssl rand -base64 32`), and the admin login values.
If you reused the Neon database from an earlier attempt, Prisma will say the database is out of sync and offer a reset. Accept it (it only holds test data).

### Try it
| What | Where |
|---|---|
| Landing | `/` |
| Sender dev login (development only) | `/login` → "Continue as demo sender" |
| Recipient view, no passcode (seeded) | `/l/demo-letter-token-dev-0001` |
| Recipient view, passcode `1234` (seeded) | `/l/demo-letter-token-dev-0002` |
| Admin (`admin` / `admin`, development only) | `/admin` |
| Component gallery (development only) | `/design` |

## 3. Google OAuth (real sender sign-in)
1. Google Cloud Console → APIs & Services → **OAuth consent screen** (External is fine) → add your email as a test user.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
3. Authorized redirect URI: `http://localhost:3000/api/auth/google/callback` (add your production URL later).
4. Put the client ID and secret into `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` and restart.

The flow is authorization-code with PKCE, implemented in `src/app/api/auth/google/*`. Sessions are database-backed (cookie holds a random token, the DB stores only its hash).

## 4. Project map
```
prisma/            schema.prisma, seed.ts
src/app/           pages and server actions
  l/[token]/       recipient: passcode gate, envelope experience, report, open tracking
  app/             sender: my letters, letter detail, studio (5 linear steps)
  admin/           admin login + overview, letters, users, reports
  api/auth/        Google OAuth + dev login
src/components/
  letter/          Scene, Envelope (ported prototype), SheetPreview, measure.ts (fold limits)
  ui/              Button, Input, Textarea, Select, Checkbox, Chip, Card, Stepper, Modal, Toast
src/themes/        letter themes (sky, blush, sage): colors only, layout stays in CSS
src/lib/           env, prisma, crypto, passcode, sessions, paper limits, status helpers
docs/              business-rules.md, reference/envelope_prototype.html
```

## 4b. Recently added
- **Fold capacity** tuned (about 170 words per letter). See `docs/calibration.md`; `/design` shows live numbers.
- **Reading size:** "Read in large text" and "Read as plain text" on every letter (also good for screen readers).
- **End of letter:** buttons for large text, "Read again" and "Write one back"; the envelope now slides fully out of view.
- **Studio:** optional title, completed steps are clickable, "Saved just now" timestamp, warning when closing the tab with unsaved changes.
- **Database:** new `Letter.title` column. Run `npx prisma migrate dev --name add_title`.

## 5. Extending later
- **New envelope / seal / material / pattern**: add a theme in `src/themes` (CSS variables). Structural options go in `Scene.module.css` / `Envelope.module.css`.
- **More folds / paper types**: `src/lib/paper.ts` (`PAPER_TYPES`) and the face components in `components/letter/faces.tsx`. Letters store `panels` as a list and a `paperType` field, so existing letters keep working.

## 6. Free deployment: Vercel + Neon

For a personal, non-commercial deployment, Vercel Hobby can host the Next.js app and Neon Free can host its PostgreSQL database. The database is separate from the app's temporary runtime, so letters and sessions remain in Postgres across restarts and redeploys. This is a free-tier setup, not an uptime or backup guarantee.

**Privacy and plan limits:** Vercel's Hobby plan is for personal or non-commercial use. Its current terms also allow submitted content to be used for AI/ML training. This app handles private letter text, so only use this option for data you are comfortable putting under those terms. Neon Free currently has usage/storage limits and suspends inactive compute; the first query wakes it automatically, but the first request can be slower. Check the [Vercel Hobby plan](https://vercel.com/docs/plans/hobby), [Vercel terms](https://vercel.com/legal/terms#hobby-plan), and [Neon pricing](https://neon.com/pricing) before launch.

### 1. Create the persistent database
1. Create a project on [Neon](https://console.neon.tech/) and choose a region close to your app's users.
2. In the Neon **Connect** dialog, copy both PostgreSQL URLs:
   - The **pooled** URL (hostname contains `-pooler`) is `DATABASE_URL`, for app requests.
   - The **direct/unpooled** URL is `DIRECT_URL`, for Prisma migrations.
3. Before the first deploy, temporarily set these two values in your ignored local `.env` and run:
   ```bash
   npx prisma migrate deploy
   ```
   This creates the schema in Neon using the checked-in migrations. Never run `db:reset` against production or commit `.env`.

### 2. Deploy the app
1. Push the project to a Git provider supported by [Vercel](https://vercel.com/), then import the repository as a new project. Keep the detected Next.js framework, build command (`npm run build`), and output settings.
2. In Vercel **Project Settings → Environment Variables**, add the following for **Production** (paste values without wrapping quotes):
   - `DATABASE_URL` — Neon pooled URL.
   - `DIRECT_URL` — Neon direct/unpooled URL.
   - `APP_URL` — the exact HTTPS production URL, such as `https://your-project.vercel.app`.
   - `SESSION_SECRET` — generate a new value with `openssl rand -base64 32`.
   - `ADMIN_USERNAME` — choose a non-default username.
   - `ADMIN_PASSWORD` — choose a unique password of at least 12 characters; production rejects `admin`.
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — create a Google OAuth web client as described below; both are required in production.
3. Redeploy after saving the environment variables. Vercel will provide an HTTPS `*.vercel.app` URL; update `APP_URL` to that exact URL and redeploy if it differs from the value you entered.
4. For a first production test, create a letter, open its recipient link, then redeploy and verify the letter still exists. Do not run `npm run db:seed` on production.

### 3. Configure Google sign-in
In the Google OAuth client, add this **Authorized redirect URI**, replacing the host with the exact production `APP_URL`:
```
https://your-project.vercel.app/api/auth/google/callback
```
Save the OAuth client ID and secret as the two Vercel environment variables above, then redeploy. If you use a custom domain later, update `APP_URL` and add that domain's callback URI in Google too.

Apply future schema changes with `npx prisma migrate deploy` against the production database before deploying code that depends on them. Keep a separate Neon database/branch for previews and development; do not point preview deployments at production data. Neon Free is not a substitute for backups, so periodically export important data and keep the export somewhere separate from the database.

Behind a proxy the client IP is read from `x-forwarded-for` (used for hashed rate-limit keys). Vercel sets this header for requests.

## 7. Known limits
- The letter scene uses its theme colors regardless of the OS dark mode.
- Cormorant Garamond and Jost cover Latin scripts. Letters in other scripts (for example Bangla) fall back to a system font; add a matching font in `layout.tsx` and `Letter.module.css` when you want that.
- No email delivery, scheduled sending, images or rich text yet (MVP scope).
- Rate limits use the database, so they are approximate under heavy parallel load.
