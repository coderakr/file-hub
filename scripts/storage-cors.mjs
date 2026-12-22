import nextEnv from "@next/env";
import { S3Client, PutBucketCorsCommand } from "@aws-sdk/client-s3";
import { storageOptions } from "../lib/server/storage-options.mjs";

nextEnv.loadEnvConfig(process.cwd());
const argument = process.argv.find((value) => value.startsWith("--origins="));
if (!argument)
  throw new Error(
    "Provide --origins=https://your-app.vercel.app,http://localhost:3000 (add --apply to save).",
  );
const origins = [
  ...new Set(
    argument
      .slice("--origins=".length)
      .split(",")
      .map((value) => {
        const url = new URL(value.trim());
        if (
          !["https:", "http:"].includes(url.protocol) ||
          url.username ||
          url.password ||
          url.pathname !== "/" ||
          url.search ||
          url.hash
        )
          throw new Error(
            "Use HTTP(S) origins without paths, credentials, queries or fragments.",
          );
        return url.origin;
      }),
  ),
];
const configuration = {
  CORSRules: [
    {
      ID: "filehub-browser-uploads",
      AllowedOrigins: origins,
      AllowedMethods: ["PUT", "GET", "HEAD"],
      AllowedHeaders: ["*"],
      ExposeHeaders: ["ETag"],
      MaxAgeSeconds: 3600,
    },
  ],
};
if (!process.argv.includes("--apply")) {
  console.log("Proposed bucket CORS configuration (replaces existing rules):");
  console.log(JSON.stringify(configuration, null, 2));
} else {
  if (!process.env.S3_BUCKET) throw new Error("S3_BUCKET is required.");
  const s3 = new S3Client(storageOptions());
  try {
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: process.env.S3_BUCKET,
        CORSConfiguration: configuration,
      }),
    );
    console.log("Bucket CORS saved for:", origins.join(", "));
  } finally {
    s3.destroy();
  }
}
