import { storageOptions } from "./storage-options.mjs";
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListPartsCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
let client: S3Client;
export const bucket = () => {
  if (!process.env.S3_BUCKET) throw new Error("S3_BUCKET is not configured.");
  return process.env.S3_BUCKET;
};
export function s3() {
  return (client ||= new S3Client({
    ...storageOptions(),
  }));
}
export async function putObject(key: string, data: Buffer, mime: string) {
  await s3().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: data,
      ContentType: mime,
    }),
  );
}
export async function beginMultipart(key: string, mime: string) {
  return (
    await s3().send(
      new CreateMultipartUploadCommand({
        Bucket: bucket(),
        Key: key,
        ContentType: mime,
      }),
    )
  ).UploadId!;
}
export async function signUploadPart(
  key: string,
  uploadId: string,
  part: number,
  size: number,
) {
  return getSignedUrl(
    s3(),
    new UploadPartCommand({
      Bucket: bucket(),
      Key: key,
      UploadId: uploadId,
      PartNumber: part,
      ContentLength: size,
    }),
    { expiresIn: 300, signableHeaders: new Set(["content-length"]) },
  );
}

export type StoredPart = { part: number; size: number; etag: string };

/** S3, not client-supplied ETags or sizes, is the source of truth. */
export async function listUploadedParts(key: string, uploadId: string) {
  const parts: StoredPart[] = [];
  let marker: string | undefined;
  do {
    const page = await s3().send(
      new ListPartsCommand({
        Bucket: bucket(),
        Key: key,
        UploadId: uploadId,
        PartNumberMarker: marker,
      }),
    );
    for (const part of page.Parts || []) {
      if (!part.PartNumber || part.Size === undefined || !part.ETag)
        throw new Error("Storage returned an incomplete part.");
      parts.push({ part: part.PartNumber, size: part.Size, etag: part.ETag });
    }
    marker = page.IsTruncated ? page.NextPartNumberMarker : undefined;
  } while (marker);
  return parts;
}

export async function objectSize(key: string): Promise<number | null> {
  try {
    const object = await s3().send(
      new HeadObjectCommand({ Bucket: bucket(), Key: key }),
    );
    return object.ContentLength ?? null;
  } catch (error) {
    if (
      (error as { $metadata?: { httpStatusCode?: number } }).$metadata
        ?.httpStatusCode === 404
    )
      return null;
    throw error;
  }
}
export async function completeMultipart(
  key: string,
  uploadId: string,
  parts: { part: number; etag: string }[],
) {
  await s3().send(
    new CompleteMultipartUploadCommand({
      Bucket: bucket(),
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: parts.map((p) => ({ PartNumber: p.part, ETag: p.etag })),
      },
    }),
  );
}
export async function abortMultipart(key: string, uploadId: string) {
  try {
    await s3().send(
      new AbortMultipartUploadCommand({
        Bucket: bucket(),
        Key: key,
        UploadId: uploadId,
      }),
    );
  } catch (error) {
    if ((error as Error).name !== "NoSuchUpload") throw error;
  }
}
export async function deleteObject(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}
export async function signedDownload(
  key: string,
  name: string,
  expiresIn = 60,
) {
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: bucket(),
      Key: key,
      ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      ResponseContentType: "application/octet-stream",
    }),
    { expiresIn },
  );
}
