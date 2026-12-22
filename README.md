# Filehub

A private cloud file workspace built with Next.js 16, React 19, Neon Postgres, and S3-compatible object storage. The interface includes drag-and-drop uploads, folders, search, category filters, list/grid views, starred files, trash, activity, account creation, and sharing.

## Run locally

Requires Node.js 26.x and a private S3-compatible bucket.

```sh
npm install
cp .env.example .env.local  # only if .env.local does not already exist
# Fill in the database and storage connection settings.
npm run db:migrate
npm run dev
```

The development environment configured for this workspace uses the existing **fileHubdb** Neon project, the isolated **filehub-development** branch, and the private **filehub** bucket. Credentials are in the ignored `.env.local`; never commit this file. The production branch was not modified.

- `DATABASE_URL`: pooled Neon Postgres connection with certificate verification.
- `DATABASE_URL_DIRECT`: direct connection used for migrations.
- `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`: Neon Object Storage connection. Standard AWS S3 also works; omit the custom endpoint and set `S3_FORCE_PATH_STYLE=false` for AWS.
- `S3_BUCKET`: private bucket name.
- `COOKIE_SECURE`: `false` for local HTTP only; set to `true` on HTTPS deployments.
- `APP_ORIGIN`: canonical public origin for same-origin checks and share links.
- `CRON_SECRET`: bearer secret used to authenticate the daily cleanup job.

## How it works

**Authentication.** An empty guest workspace is created on first visit without writing sample objects to storage. Guests must sign in or register before uploading. Every registered account has a 100 MB (100 MiB) storage limit, including existing accounts that previously had larger quotas. Registered users can sign out and return with email/password. Passwords use Node's salted scrypt; only hashes of opaque session tokens are stored in Postgres. Session cookies are HttpOnly, SameSite=Lax, and expire after seven days. Mutation routes enforce same-origin browser requests. Account creation and sign-in are rate-limited.

**Multipart uploads.** The server reserves quota and issues short-lived, length-bound part URLs; the browser sends 5 MiB parts directly to private S3-compatible storage. The API receives only JSON metadata, so large uploads work within Vercel Hobby's request-body limit. Completion reads and validates S3's part metadata and final object size before publishing the file. Each file must fit within the account’s remaining 100 MiB quota; stored files (including trash) and pending uploads count toward it. Upload creation, part authorization, and completion all reject guest sessions. See [the source map and lifecycle](docs/ARCHITECTURE.md).

**Sharing and permissions.** Objects remain private. Downloads return short-lived S3 presigned URLs. Public sharing links have a 1-hour, 24-hour, or 7-day expiry and can be revoked. Every link resolution checks Postgres before issuing a presigned URL. A presigned URL already issued remains usable for up to 60 seconds. Owners can grant an existing account viewer (download) or editor (download and rename) access. Ownership is enforced on organizing, deleting, sharing, and permission changes. Collaborator access does not send email.

**Quotas and trash.** Quotas include stored files, trash, and reserved uploads. Moving to trash revokes public share links; permanent deletion removes the S3 object and database record. Restore is available until permanent deletion. Failed client uploads are aborted; `npm run uploads:cleanup` releases abandoned uploads older than 24 hours. The included Vercel cron route runs this maintenance daily when `CRON_SECRET` is configured.

**Persistence.** Metadata lives in a dedicated `filehub` Postgres schema. Objects live in the private S3 bucket under `<user-id>/<file-id>` keys. No SQLite or local object-storage fallback is used. Schema changes are versioned in `db/001-initial.sql` and applied with a direct Postgres connection.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
npm test
```

The integration tests require the app on `http://localhost:3001` (override with `TEST_BASE_URL`). They check folder/search/grid UI, a real two-part 6 MiB upload and byte-for-byte cloud download, quota rejection, registration and sign-in, session invalidation, viewer/editor/owner permissions, cross-origin rejection, expiring-link revocation, trash/restore, and mobile navigation. The upload regressions also cover guest rejection, legacy quota caps, signed part lengths, concurrent quota reservations, completion retries, cancellation, expiration, cleanup, and recovery after storage completion. They create temporary test accounts and remove their objects and database rows afterward. Install Chromium once with `npx playwright install chromium`.

## Deploy on Vercel Hobby

Follow [the complete deployment guide](docs/DEPLOYMENT.md) for production Neon resources, migrations, Vercel environment variables, bucket CORS, daily cleanup, and verification. No Pro upload setting is required. The guide also covers standard AWS S3.

Browser uploads require bucket CORS. Preview a rule using `npm run storage:cors -- --origins=http://localhost:3000,http://localhost:3001`; add `--apply` to replace the configured bucket's CORS rules with it.

See [the architecture guide](docs/ARCHITECTURE.md) before changing the UI or upload lifecycle.

This implementation supports password-based accounts; email verification, password reset, MFA, billing, and antivirus scanning are not implemented. Email addresses are account identifiers, not verified identities. Add verified-email authentication before using email-based collaboration in an untrusted public deployment. Protect guest provisioning behind a trusted reverse proxy that overwrites `x-forwarded-for`, and disable or further limit guest creation for public production. The file list currently fetches up to 1,000 files per workspace. Guests and activity records need an application-specific retention policy before a public launch.

Storage integration follows the [Neon S3 compatibility reference](https://neon.com/docs/storage/s3-compatibility) and the [AWS multipart upload API](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/command/UploadPartCommand/).
