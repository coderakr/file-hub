# Source map

`app/page.tsx` is the page entry point. The interactive workspace is composed from focused components under `features/workspace`; server code lives under `lib/server`.

| Location                                               | Responsibility                                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `features/workspace/workspace-dashboard.tsx`           | Page composition, drag/drop surface, notifications                                         |
| `features/workspace/components/`                       | Navigation, toolbar, file list, storage chart, activity, upload progress, reusable visuals |
| `features/workspace/dialogs/`                          | One component per account, sharing, upload, or file-action dialog                          |
| `features/workspace/hooks/use-workspace-data.ts`       | Fetch and initialize the authenticated workspace                                           |
| `features/workspace/hooks/use-workspace-controller.ts` | Shared navigation, selection, dialogs, and file actions                                    |
| `features/workspace/hooks/use-file-uploads.ts`         | Upload queue and UI progress; prevents overlapping batches                                 |
| `features/workspace/workspace-context.tsx`             | Typed access to shared state within the dashboard                                          |
| `lib/client/api.ts`                                    | JSON API client and response errors                                                        |
| `lib/client/uploads.ts`                                | Direct browser-to-storage multipart transfer and retries                                   |
| `lib/uploads.ts`                                       | Part sizes, maximum file size, and upload lifetime                                         |
| `lib/types.ts`                                         | Shared DTOs and file formatting/category helpers                                           |
| `app/api/**/route.ts`                                  | Small Next.js route adapters with explicit HTTP methods                                    |
| `lib/server/http.ts`                                   | Bounded JSON parsing, same-origin guard, authentication wrapper, error mapping             |
| `lib/server/handlers/`                                 | Authentication, workspace, folder, and file HTTP behavior                                  |
| `lib/server/services/uploads.ts`                       | Quota reservation, signing, verified completion, cancellation                              |
| `lib/server/db.ts`                                     | Pooled Postgres queries and transactions                                                   |
| `lib/server/auth.ts`                                   | Password hashing and session cookies                                                       |
| `lib/server/files.ts`                                  | File access checks and DTO mapping                                                         |
| `lib/server/storage.ts`                                | S3 SDK operations and presigned URLs                                                       |
| `lib/server/cleanup.mjs`                               | Shared maintenance implementation for CLI and cron                                         |
| `scripts/`                                             | Migration, cleanup, and explicit bucket CORS configuration commands                        |
| `tests/`                                               | Live integration and browser regressions, with scoped fixture cleanup                      |

Client components import shared types and client helpers. Credentials, SQL, and S3 credentials remain on the server. The `.mjs` maintenance/configuration helpers are intentionally runnable from plain Node as well as Next.js.

## Upload lifecycle

```mermaid
sequenceDiagram
    participant Browser
    participant API as Next.js API
    participant DB as Neon Postgres
    participant Storage as Private S3 storage
    Browser->>API: POST /uploads (name, size, MIME, folder)
    API->>DB: Lock owner and reserve quota
    API->>Storage: CreateMultipartUpload
    API-->>Browser: Upload ID and part size
    loop Each 5 MiB part
        Browser->>API: POST /uploads/:id/parts/:part/sign
        API-->>Browser: Short-lived URL for this part and length
        Browser->>Storage: PUT file bytes directly
    end
    Browser->>API: POST /uploads/:id/complete
    API->>DB: Lock upload
    API->>Storage: ListParts, validate sizes, CompleteMultipartUpload, HeadObject
    API->>DB: Insert file and remove reservation atomically
    API-->>Browser: Success
```

- All control endpoints require the owner's authenticated session; sharing does not grant upload control.
- Signatures expire after five minutes and bind a part number, upload ID, object key, and Content-Length. Browsers set Content-Length from the Blob automatically.
- The completion endpoint ignores client-provided part metadata. It reads S3's part numbers, sizes and ETags, validates every part, and checks the completed object's size.
- Completion and cancellation hold the upload row lock while changing storage. Cleanup uses the same lock with `SKIP LOCKED`. No persistent `completing` state is needed for new uploads.
- A repeated completion returns success for an already-recorded file. If storage completed but the database commit failed, the next attempt can reconcile the existing object.
- Quota includes files (including trash) and reservations. Finalization moves the same byte count from reservation to stored file in one transaction.
- Failed transfers request cancellation. Daily cleanup handles abandoned requests. Storage and Postgres are separate systems, so retries and reconciliation remain necessary.
- There is no browser reload/resume support. The current queue retries parts while the page is open; reopening the page starts a new upload.

## Making changes

Add a visual section in `components/` and use the workspace context for shared state. Keep pure presentation helpers independent of the context when they need only a file or color prop. Keep network upload mechanics in `lib/client/uploads.ts`, separate from React progress state.

Add an API operation as an explicit route adapter, reuse `apiRoute` or `authenticatedRoute`, and put data/storage logic in a handler or service. Return DTOs rather than raw secrets or storage keys. Do not send file bodies through a Vercel route.

The initial schema is idempotent. Future schema changes should use new versioned migrations and an updated migration runner; do not delete production tables to accommodate a refactor.

## Upload access and quotas

`lib/storage-policy.ts` defines the 100 MiB account cap. The user DTO and server quota checks clamp old database values to this cap, while preserving smaller quotas. Registration stores the current limit; `db/002-storage-quota.sql` also persists it for existing accounts. Existing files are never deleted by this migration.

`services/uploads.ts` rejects guests before starting, signing, or completing an upload. Quota checks include trash and all reservations and run under an owner row lock. Signing and completion recheck usage so reservations from an older deployment cannot bypass a reduced quota. Cancellation remains available to release existing reservations.

Guest initialization creates no sample storage objects. The sample generator lives under `tests/fixtures/` and is used only by integration tests. All UI upload entry points route guests to sign-in, while server authorization remains the source of truth.
