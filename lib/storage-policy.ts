/** Account storage limit, displayed as 100 MB in the interface (100 MiB). */
export const ACCOUNT_STORAGE_QUOTA = 100 * 1024 * 1024;

/** Apply the current cap to legacy accounts while preserving smaller limits. */
export function storageQuota(savedQuota: number) {
  return Math.min(savedQuota, ACCOUNT_STORAGE_QUOTA);
}
