# Deploy Filehub to Vercel Hobby

The updated app uploads file parts **directly from the browser to private Neon/S3 storage**. Vercel receives small JSON requests to authorize, complete, and cancel uploads. Downloads also go directly to storage through signed URLs. You do not need Pro, 4 GB function memory, or `VERCEL_SUPPORT_LARGE_REQUEST_BODY` for this upload flow. Signed-in accounts have 100 MB (100 MiB) of total storage and use 5 MiB upload parts. Guests cannot upload.

Vercel's [default function request limit](https://vercel.com/docs/functions/limitations) remains 4.5 MB. Database/storage usage is billed or limited separately by your provider. Check [Hobby plan eligibility and allowances](https://vercel.com/docs/plans/hobby) for your intended use.

## 1. Prepare the production database and bucket

The existing local `.env.local` points at the **filehub-development** Neon branch. It is not a production configuration.

In the Neon console, select the branch you want to use for production. Obtain its pooled and direct Postgres connection strings. Create a **private** bucket named `filehub`, and obtain that branch's storage endpoint, region, access key ID, and secret. Use credentials with the storage operations required by the app: put, get/head, delete, create/list/upload/complete/abort multipart. The CORS setup command also needs bucket CORS configuration permission.

Keep production and preview database/storage pairs separate. Do not reset the production database to deploy this refactor: the existing schema remains compatible. The old `filehub.parts` table is retained for compatibility but the new upload flow reads part metadata from storage.

Create an ignored `.env.production.local` on your own machine, using `.env.example` as a reference. Fill **both** database URLs and all storage variables with production values. This file must not be committed.

Apply the schema once, before the first deployment:

```bash
node --env-file=.env.production.local scripts/migrate.mjs
```

The command uses `DATABASE_URL_DIRECT`, falling back to `DATABASE_URL`. Explicit `--env-file` values take precedence over local development values. Run this command when applying a new database migration, rather than in every Vercel build. The current migrations are idempotent.

### Updating an existing deployment to the 100 MB limit

Push the updated source to your production Git branch and wait for the new Vercel deployment. The server immediately caps old 10 GiB quotas at 100 MiB, blocks guest upload creation/signing/completion, and stops creating sample objects for new guests.

To persist the smaller quotas in the production database, run locally with your production connection strings:

```bash
node --env-file=.env.production.local scripts/migrate.mjs
```

`002-storage-quota.sql` lowers quotas above 104857600 bytes and preserves smaller limits. It does not delete files. Accounts already above the cap can still access and delete their files, but cannot upload more until their stored files and pending reservations fit. Old pending uploads above the cap cannot be signed or completed; cancellation and scheduled cleanup remain available. Previously issued storage URLs can remain valid for up to five minutes; guest completion is blocked by the new server. Existing guest files are not automatically deleted.

## 2. Commit and import the project

Use Node.js **26.x**, matching `package.json`, and install dependencies with:

```bash
npm ci
npm run lint
npm run typecheck
npm run build
```

Push the project to your Git provider. Include the lockfile, `vercel.json`, migrations, and documentation. Exclude `.env*` secrets, `node_modules`, `.next`, and test artifacts; `.gitignore` already covers these.

If this folder is not a Git repository yet, create an empty repository on your Git provider, then run the following locally (replace the example remote):

```bash
git init
git add .
git commit -m "Prepare Filehub for Vercel Hobby"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

In Vercel, choose **Add New → Project**, import the repository, and select your Hobby account.

| Setting          | Value                                                   |
| ---------------- | ------------------------------------------------------- |
| Framework preset | Next.js                                                 |
| Root directory   | The folder containing this project's `package.json`     |
| Node.js version  | 26.x                                                    |
| Install command  | `npm ci`                                                |
| Build command    | `npm run build`                                         |
| Output directory | Leave the Next.js default                               |
| Fluid Compute    | Enabled; default memory is sufficient                   |
| Function region  | Singapore (`sin1`), already configured in `vercel.json` |

The configured region matches the existing Neon region, `ap-southeast-1`. Change it if you choose a different database region. [Region settings](https://vercel.com/docs/functions/configuring-functions/region), [supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

## 3. Set Vercel environment variables

Add these under **Project Settings → Environment Variables**, scoped to **Production**:

| Variable                | Production value                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `DATABASE_URL`          | Pooled Neon Postgres URL, with TLS verification enabled                                    |
| `AWS_ENDPOINT_URL_S3`   | Storage endpoint for the production Neon branch                                            |
| `AWS_REGION`            | `ap-southeast-1` for the current region                                                    |
| `AWS_ACCESS_KEY_ID`     | Production storage access key ID                                                           |
| `AWS_SECRET_ACCESS_KEY` | Production storage secret                                                                  |
| `S3_BUCKET`             | `filehub`, or your private bucket name                                                     |
| `S3_FORCE_PATH_STYLE`   | `true` for Neon                                                                            |
| `COOKIE_SECURE`         | `true`                                                                                     |
| `APP_ORIGIN`            | Canonical app origin, e.g. `https://your-app.vercel.app`, without a path or trailing slash |
| `CRON_SECRET`           | A randomly generated secret of at least 32 characters                                      |

Generate the cron secret locally, and store it in your password manager and Vercel:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

`DATABASE_URL_DIRECT` is only needed on the machine or CI job running migrations. No database or storage credential should use a `NEXT_PUBLIC_` prefix.

If your final domain is not known yet, leave `APP_ORIGIN` unset for the initial deployment. Once Vercel assigns the domain, set it and redeploy. The app enforces this exact origin for browser mutations. Use the canonical domain when testing; other production aliases will be rejected unless you leave this optional setting unset. Changing environment variables requires a redeployment.

For **AWS S3**, omit `AWS_ENDPOINT_URL_S3` and `S3_ENDPOINT`, use your bucket's AWS region and IAM credentials, and set `S3_FORCE_PATH_STYLE=false`. The remaining application steps are the same. Keep the bucket private.

## 4. Allow browser uploads with bucket CORS

The bucket must allow the exact origin from which the browser uploads. A signed URL provides authorization; CORS allows the browser to send the request. Neither requires public bucket access. Neon-created buckets may already have a permissive default CORS rule; S3-created buckets need configuration. [Neon CORS reference](https://neon.com/docs/storage/s3-compatibility).

Use the production storage credentials in `.env.production.local`. Preview the rule first, replacing the example with your real domain:

```bash
node --env-file=.env.production.local scripts/storage-cors.mjs \
  --origins=https://your-app.vercel.app
```

Save it after reviewing the output:

```bash
node --env-file=.env.production.local scripts/storage-cors.mjs \
  --origins=https://your-app.vercel.app --apply
```

**This replaces the bucket's existing CORS rules.** Supply all origins that must remain allowed, separated by commas. For example, add both your custom domain and your Vercel project domain if both are used. Do not include paths. The script allows PUT/GET/HEAD, request headers, and exposes ETag.

For local development, configure the development bucket separately:

```bash
npm run storage:cors -- --origins=http://localhost:3000,http://localhost:3001 --apply
```

For previews, use a separate Neon branch and preview credentials. Add the preview deployment's exact origin to that bucket's CORS configuration. Leave `APP_ORIGIN` unset in Preview, or configure it for the specific preview domain; do not copy the production origin into Preview.

## 5. Deploy and confirm cleanup

Click **Deploy**. Future pushes to your production branch deploy through Vercel's Git integration.

The included `vercel.json` schedules `/api/cron/cleanup` daily at `0 3 * * *`. On Hobby this runs sometime during **03:00–03:59 UTC**. Vercel sends `CRON_SECRET` as a bearer token; the route rejects missing or incorrect secrets. Cron jobs run on production deployments. [Cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [cron authentication](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).

The job aborts uploads older than 24 hours, releases their quota reservations, removes orphaned completed objects associated with those uploads, and deletes expired sessions, shares, and rate-limit records. Each invocation handles at most 100 uploads with a time budget. Inspect the response/logs for `failed` or a growing `remaining` backlog. Manual maintenance is also available:

```bash
node --env-file=.env.production.local scripts/cleanup-uploads.mjs
```

A daily schedule means abandoned reservations can remain for roughly 24–48 hours, longer if cleanup has a backlog. This is not a cleanup policy for guest accounts or completed files.

## 6. Verify your deployment

1. Open the canonical app domain. Confirm the workspace loads.
2. Create an account, sign out, and sign in again.
3. Upload a small file and a file larger than 5 MiB. In browser DevTools → Network, the large **PUT** requests should go to the storage hostname. `/api/uploads/...` requests should contain only metadata.
4. Download the uploaded file and compare its contents with the original.
5. Create a share link, open it in a private browser window, revoke it, and confirm the link no longer works. Already-issued download URLs remain valid for up to 60 seconds.
6. Check rename, folder movement, trash/restore, and permission restrictions using a second account.
7. Inspect the cleanup job's logs after its first run. Opening its endpoint without authorization should return 401.

For automated checks, run against a development database and storage bucket, not your production data:

```bash
# Terminal 1, using development .env.local
npm run dev -- --port 3001

# Terminal 2
npx playwright install chromium
npm test
```

The tests create temporary accounts and objects and remove them afterward. Use `TEST_BASE_URL` if your test server is on a different port; it must use the same database/storage environment as the test runner.

## Troubleshooting

| Symptom                                               | Check                                                                                                                 |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Upload fails with a browser CORS/network error        | Add the current page's exact origin to the correct bucket's CORS rules; verify endpoint and credentials               |
| A large upload reaches Vercel and returns 413         | Confirm the updated frontend is deployed; refresh old tabs and remove stale service-worker/proxy caches if applicable |
| API says “This request must come from Filehub”        | `APP_ORIGIN` must match the browser origin exactly; redeploy after changing it                                        |
| Login does not persist                                | Use HTTPS and `COOKIE_SECURE=true` on Vercel; local HTTP needs `false`                                                |
| Workspace/API fails on the first request              | Confirm production schema migration and the pooled database connection; check function logs                           |
| Cleanup returns 401                                   | Set `CRON_SECRET` for Production and redeploy                                                                         |
| Quota remains reserved after a failed upload          | Browser cancellation may have lost connectivity; check the next cleanup run and its backlog                           |
| Local Turbopack build repeats an old EPERM port error | Confirm the environment permits local worker ports, then clear the failed build cache and retry                       |

## Current product limits

This deployment work preserves the existing authentication features. Email verification, password reset, MFA, malware scanning, and billing are not implemented. Account email addresses are not verified identities, so email-based collaborator invitations need verified-email authentication before an untrusted public launch. Guest creation produces real storage objects and needs a retention/abuse policy for public use. The workspace currently loads at most 1,000 files.
