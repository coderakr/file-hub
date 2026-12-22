/** Shared by the app and standalone maintenance scripts. Credentials stay in the SDK env chain. */
export function storageOptions() {
  return {
    region: process.env.AWS_REGION || process.env.S3_REGION || "us-east-1",
    endpoint:
      process.env.AWS_ENDPOINT_URL_S3 || process.env.S3_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    requestChecksumCalculation: /** @type {const} */ ("WHEN_REQUIRED"),
    responseChecksumValidation: /** @type {const} */ ("WHEN_REQUIRED"),
  };
}
