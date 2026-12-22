import { fail } from "./errors";
export function validateName(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > 180 ||
    /[\x00-\x1f/\\]/.test(value)
  )
    fail(400, "Use a name between 1 and 180 characters, without slashes.");
  return (value as string).trim();
}
export function validateEmail(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  )
    fail(400, "Enter a valid email address.");
  return (value as string).trim().toLowerCase();
}
