import { randomUUID } from "node:crypto";
import { categoryOf } from "../../lib/types";
import { logActivity } from "../../lib/server/activity";
import { query } from "../../lib/server/db";
import { putObject } from "../../lib/server/storage";

function pdf(title: string, subtitle: string) {
  const stream = `BT /F1 28 Tf 60 730 Td (${title}) Tj /F1 12 Tf 0 -40 Td (${subtitle}) Tj 0 -30 Td (Created with Filehub. Your ideas, in one place.) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((n) => `${String(n).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out);
}
export async function seedWorkspace(userId: string) {
  const folders = [
    "Brand assets",
    "Design projects",
    "Marketing",
    "Documents",
  ].map((name, i) => ({
    id: randomUUID(),
    name,
    color: ["green", "blue", "purple", "orange"][i],
  }));
  for (const folder of folders)
    await query("INSERT INTO filehub.folders VALUES ($1,$2,$3,$4)", [
      folder.id,
      userId,
      folder.name,
      folder.color,
    ]);
  const svg = (color: string, title: string) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="${color}"/><circle cx="930" cy="250" r="330" fill="#ffffff" opacity=".18"/><circle cx="300" cy="800" r="400" fill="#152d23" opacity=".15"/><text x="100" y="420" font-family="Arial" font-size="80" fill="#fff">${title}</text><text x="105" y="490" font-family="Arial" font-size="24" fill="#fff">A little room for big ideas.</text></svg>`,
    );
  const samples = [
    {
      name: "Brand guidelines.pdf",
      mime: "application/pdf",
      data: pdf(
        "Brand guidelines",
        "A thoughtful identity. A consistent voice.",
      ),
      folder: 0,
      starred: 1,
    },
    {
      name: "Website exploration.svg",
      mime: "image/svg+xml",
      data: svg("#71917c", "Make room for possibility."),
      folder: 1,
      starred: 1,
    },
    {
      name: "Q4 marketing plan.pdf",
      mime: "application/pdf",
      data: pdf(
        "Q4 marketing plan",
        "Our next chapter starts with a great story.",
      ),
      folder: 2,
      starred: 0,
    },
    {
      name: "Project proposal.pdf",
      mime: "application/pdf",
      data: pdf(
        "Project proposal",
        "Purpose, people, and a clear plan forward.",
      ),
      folder: 3,
      starred: 0,
    },
    {
      name: "Campaign moodboard.svg",
      mime: "image/svg+xml",
      data: svg("#ba946f", "The everyday, reimagined."),
      folder: 2,
      starred: 0,
    },
    {
      name: "Budget overview.csv",
      mime: "text/csv",
      data: Buffer.from(
        "Category,Planned,Actual\nDesign,5000,4200\nMarketing,8000,6500\nOperations,3000,2800\n",
      ),
      folder: 3,
      starred: 0,
    },
    {
      name: "Design tokens.json",
      mime: "application/json",
      data: Buffer.from(
        JSON.stringify(
          {
            colors: { forest: "#2b5743", sage: "#e8ede5", ink: "#25392f" },
            spacing: [4, 8, 16, 24, 32],
            font: "Geist",
          },
          null,
          2,
        ),
      ),
      folder: 1,
      starred: 0,
    },
    {
      name: "Getting started.md",
      mime: "text/markdown",
      data: Buffer.from(
        "# Welcome to Filehub\n\nUpload your files, organize them into folders, and share a little inspiration.\n\n- Upload supports multipart transfers.\n- Share expiring links, or invite an account by email.\n- Create an account to keep your workspace.\n",
      ),
      folder: 3,
      starred: 0,
    },
  ];
  await Promise.all(
    samples.map(async (sample, index) => {
      const id = randomUUID();
      const key = `${userId}/${id}`;
      await putObject(key, sample.data, sample.mime);
      await query(
        "INSERT INTO filehub.files (id,user_id,name,size,mime,category,folder,starred,created,object_key,sample) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)",
        [
          id,
          userId,
          sample.name,
          sample.data.length,
          sample.mime,
          categoryOf(sample.mime, sample.name),
          folders[sample.folder].id,
          Boolean(sample.starred),
          new Date(Date.now() - index * 3_600_000).toISOString(),
          key,
        ],
      );
    }),
  );
  await logActivity(userId, "added", "Brand guidelines.pdf");
  await logActivity(userId, "created", "Design projects");
  await logActivity(userId, "added", "Website exploration.svg");
}
