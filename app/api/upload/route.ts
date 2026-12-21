import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  sanitizeUploadFilename,
  validateUploadedFileSignature,
} from "@/lib/security/file-check";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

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
 * - Authenticated users only + rate limited.
 * - Validates MIME type allowlist, filename extension, binary magic bytes, and 4 MB size limit.
 * - Uses Vercel Blob REST API when BLOB_READ_WRITE_TOKEN is configured (free tier).
 * - Otherwise returns a clear 501 asking users to paste a Google Drive / cloud share link ($0 DB cost).
 */
export async function POST(req: Request) {
  const actor = await getCurrentUser();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clientIp = getClientIpFromHeaders(req.headers);
  const limit = checkRateLimit(`${actor.userId}:${clientIp}`, {
    namespace: "api:upload:user",
    limit: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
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

  const bytes = new Uint8Array(await file.arrayBuffer());
  const signatureCheck = validateUploadedFileSignature(bytes, file.type, file.name);
  if (!signatureCheck.ok) {
    return NextResponse.json({ error: signatureCheck.error }, { status: 400 });
  }

  const safeName = sanitizeUploadFilename(file.name);
  const objectPath = `uploads/${actor.schoolId ?? "platform"}/${Date.now()}-${safeName}`;

  const uploadRes = await fetch(`https://blob.vercel-storage.com/${objectPath}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type,
      "x-content-type-options": "nosniff",
    },
    body: bytes,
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
    name: safeName,
  });
}
