import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB free-tier friendly cap
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
]);

/**
 * Free-tier friendly file upload endpoint.
 * - Authenticated users only.
 * - Validates MIME type allowlist and 4 MB size limit.
 * - Uses Vercel Blob REST API when BLOB_READ_WRITE_TOKEN is configured (free tier).
 * - Otherwise returns a clear 501 asking users to paste a Google Drive / cloud share link ($0 DB cost).
 */
export async function POST(req: Request) {
  const actor = await getCurrentUser();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return NextResponse.json(
      {
        error:
          "Direct file storage is not enabled yet. Paste a Google Drive / OneDrive share link or plain text instead (0 MB database cost).",
      },
      { status: 501 }
    );
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: "Only PDF, JPG, PNG, WebP, or TXT files are allowed" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "File size must be 4 MB or smaller. Use a Google Drive link for larger files." },
      { status: 400 }
    );
  }

  const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 80);
  const objectPath = `uploads/${actor.schoolId ?? "platform"}/${Date.now()}-${safeName}`;

  const uploadRes = await fetch(`https://blob.vercel-storage.com/${objectPath}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type,
      "x-content-type-options": "nosniff",
    },
    body: file.stream(),
  });

  if (!uploadRes.ok) {
    return NextResponse.json(
      { error: "Upload failed. Please try a Google Drive share link instead." },
      { status: 502 }
    );
  }

  const data = (await uploadRes.json()) as { url?: string };
  if (!data.url) {
    return NextResponse.json({ error: "Storage returned invalid URL" }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    url: data.url,
    name: file.name,
  });
}
