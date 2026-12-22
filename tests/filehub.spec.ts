import { expect, test } from "@playwright/test";
import { createdUsers, cleanupTestUsers } from "./helpers";
import { seedWorkspace } from "./fixtures/seed-workspace";
const stamp = Date.now();
const password = "Filehub-test-password-42!";
test.afterAll(cleanupTestUsers);

test("workspace, multipart storage, authentication, permissions, and mobile navigation", async ({
  page,
  playwright,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByText("All changes saved", { exact: true }),
  ).toBeVisible({ timeout: 60000 });
  const owner = page.request;
  const workspace = await (await owner.get("/api/workspace")).json();
  createdUsers.push(workspace.user.id);
  expect(workspace.storage).toBe("s3");
  expect(workspace.files).toHaveLength(0);
  expect(workspace.used).toBe(0);
  const uploadRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/uploads"))
      uploadRequests.push(request.url());
  });
  await page.getByRole("button", { name: "Upload files", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "guest.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("blocked"),
  });
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  const droppedFiles = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(
      new File(["blocked"], "guest-drop.txt", { type: "text/plain" }),
    );
    return transfer;
  });
  await page
    .locator(".app-shell")
    .dispatchEvent("drop", { dataTransfer: droppedFiles });
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  expect(uploadRequests).toEqual([]);
  // Register from the upload sign-in prompt; preserve the guest workspace identity.
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Your name" })
    .fill("Integration Owner");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill(`owner-${stamp}@filehub.test`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(
    page.getByText("Welcome home. Your account is ready."),
  ).toBeVisible({ timeout: 20000 });
  const registeredWorkspace = await (await owner.get("/api/workspace")).json();
  expect(registeredWorkspace.user.id).toBe(workspace.user.id);
  expect(registeredWorkspace.user.guest).toBe(false);
  expect(registeredWorkspace.user.quota).toBe(100 * 1024 ** 2);
  // Sample files are test fixtures only; opening a guest session writes no objects.
  await seedWorkspace(workspace.user.id);
  await page.reload();
  await expect(page.locator("tbody tr")).toHaveCount(8);

  await page
    .getByRole("button", { name: "New folder", exact: true })
    .first()
    .click();
  await page
    .getByRole("textbox", { name: "Folder name" })
    .fill("Test collection");
  await page
    .getByRole("button", { name: "Create folder", exact: true })
    .click();
  await expect(
    page.locator(".folder-card").filter({ hasText: "Test collection" }),
  ).toBeVisible();
  await page
    .locator(".folder-card")
    .filter({ hasText: "Test collection" })
    .click();
  await expect(
    page.getByRole("heading", { name: "A fresh start", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Back to all files/ }).click();
  await page
    .getByRole("textbox", { name: "Search files" })
    .fill("Brand guidelines");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(page.locator(".file-grid-card")).toHaveCount(8);
  await page.getByRole("button", { name: "List view" }).click();
  const tooBig = await owner.post("/api/uploads", {
    data: {
      name: "quota.bin",
      size: 101 * 1024 * 1024,
      mime: "application/octet-stream",
    },
  });
  expect(tooBig.status()).toBe(413);
  const noAuth = await playwright.request.newContext({
    baseURL: process.env.TEST_BASE_URL || "http://localhost:3001",
  });
  expect((await noAuth.get("/api/workspace")).status()).toBe(401);
  expect(
    (
      await owner.post("/api/folders", {
        headers: { Origin: "https://untrusted.invalid" },
        data: { name: "no" },
      })
    ).status(),
  ).toBe(403);
  const apiBodySizes: number[] = [];
  const directParts: number[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/uploads"))
      apiBodySizes.push(request.postDataBuffer()?.length || 0);
    if (request.method() === "PUT" && url.searchParams.has("uploadId"))
      directParts.push(Number(url.searchParams.get("partNumber")));
  });
  // A real 6 MB file exercises two S3 parts, completion, and byte-for-byte download.
  const content = Buffer.alloc(6 * 1024 * 1024 + 47, 0x61);
  content.write("Filehub multipart integration test");
  await page.locator('input[type="file"]').setInputFiles({
    name: "multipart-test.txt",
    mimeType: "text/plain",
    buffer: content,
  });
  await expect(page.getByText("All settled in", { exact: false })).toBeVisible({
    timeout: 90000,
  });
  expect(directParts).toEqual([1, 2]);
  expect(Math.max(...apiBodySizes)).toBeLessThan(16_000);
  const updated = await (await owner.get("/api/workspace")).json();
  const file = updated.files.find(
    (f: { name: string }) => f.name === "multipart-test.txt",
  );
  expect(file.size).toBe(content.length);
  const download = await (
    await owner.get(`/api/files/${file.id}/download`)
  ).json();
  expect(download.url).toContain("X-Amz-Signature");
  const downloaded = await noAuth.get(download.url);
  expect(downloaded.ok()).toBeTruthy();
  expect(await downloaded.body()).toEqual(content);
  const shared = await (
    await owner.post(`/api/files/${file.id}/share`, { data: { hours: 1 } })
  ).json();
  const publicDownload = await noAuth.get(shared.url);
  expect(publicDownload.ok()).toBeTruthy();
  expect(await publicDownload.body()).toEqual(content);
  await owner.delete(`/api/files/${file.id}/share`);
  expect((await noAuth.get(shared.url)).status()).toBe(404);
  const viewer = await playwright.request.newContext({
    baseURL: process.env.TEST_BASE_URL || "http://localhost:3001",
  });
  const viewerEmail = `viewer-${stamp}@filehub.test`;
  const registered = await viewer.post("/api/auth/register", {
    data: { name: "Integration Viewer", email: viewerEmail, password },
  });
  expect(registered.status()).toBe(200);
  createdUsers.push((await registered.json()).user.id);
  expect((await viewer.get(`/api/files/${file.id}/download`)).status()).toBe(
    403,
  );
  expect(
    (
      await owner.post(`/api/files/${file.id}/permissions`, {
        data: { email: viewerEmail, permission: "viewer" },
      })
    ).status(),
  ).toBe(200);
  expect((await viewer.get(`/api/files/${file.id}/download`)).status()).toBe(
    200,
  );
  expect(
    (
      await viewer.patch(`/api/files/${file.id}`, {
        data: { name: "not-allowed.txt" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await viewer.post(`/api/files/${file.id}/share`, { data: { hours: 1 } })
    ).status(),
  ).toBe(403);
  await owner.post(`/api/files/${file.id}/permissions`, {
    data: { email: viewerEmail, permission: "editor" },
  });
  expect(
    (
      await viewer.patch(`/api/files/${file.id}`, {
        data: { name: "renamed-test.txt" },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await viewer.patch(`/api/files/${file.id}`, { data: { deleted: true } })
    ).status(),
  ).toBe(403);
  await owner.delete(`/api/files/${file.id}/permissions`, {
    data: { email: viewerEmail },
  });
  expect((await viewer.get(`/api/files/${file.id}/download`)).status()).toBe(
    403,
  );
  await viewer.post("/api/auth/logout");
  expect((await viewer.get("/api/workspace")).status()).toBe(401);
  expect(
    (
      await viewer.post("/api/auth/login", {
        data: { email: viewerEmail, password: "wrong-password" },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await viewer.post("/api/auth/login", {
        data: { email: viewerEmail, password },
      })
    ).status(),
  ).toBe(200);
  // Trash revokes share links and blocks downloads; restoring restores the file.
  await owner.patch(`/api/files/${file.id}`, { data: { deleted: true } });
  expect((await owner.get(`/api/files/${file.id}/download`)).status()).toBe(
    404,
  );
  await owner.patch(`/api/files/${file.id}`, { data: { deleted: false } });
  expect((await owner.get(`/api/files/${file.id}/download`)).status()).toBe(
    200,
  );
  await page.reload();
  await expect(
    page.getByText("All changes saved", { exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Starred", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Starred", exact: true }).first(),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(2);
  expect(errors).toEqual([]);
  await viewer.dispose();
  await noAuth.dispose();
});
