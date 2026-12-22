/** S3 requires at least 5 MiB for every part except the final one. */
export const UPLOAD_PART_SIZE = 5 * 1024 * 1024;
export const MAX_FILE_SIZE = ACCOUNT_STORAGE_QUOTA;
export const UPLOAD_LIFETIME_MS = 24 * 60 * 60 * 1000;

export function partCount(size: number) {
  return Math.ceil(size / UPLOAD_PART_SIZE);
}

export function partSize(size: number, part: number) {
  return Math.min(UPLOAD_PART_SIZE, size - (part - 1) * UPLOAD_PART_SIZE);
}
import { ACCOUNT_STORAGE_QUOTA } from "./storage-policy";
