const ALLOWED_EXTENSIONS_BY_MIME: Record<string, readonly string[]> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "text/plain": [".txt"],
};

const DANGEROUS_EXTENSION_PATTERN =
  /\.(html?|xhtml|svg|xml|js|mjs|cjs|ts|tsx|jsx|php|phtml|asp|aspx|jsp|sh|bash|bat|cmd|ps1|exe|dll|so|py|rb|pl|cgi)$/i;

/**
 * Validates both filename extension and binary magic bytes to prevent
 * disguised HTML/SVG/script uploads spoofing an allowed Content-Type header.
 */
export function validateUploadedFileSignature(
  bytes: Uint8Array,
  mimeType: string,
  fileName: string
): { ok: true } | { ok: false; error: string } {
  const allowedExts = ALLOWED_EXTENSIONS_BY_MIME[mimeType];
  if (!allowedExts) {
    return { ok: false, error: "File type is not allowed" };
  }

  const trimmedName = fileName.trim();
  if (!trimmedName || DANGEROUS_EXTENSION_PATTERN.test(trimmedName)) {
    return { ok: false, error: "Dangerous file extension is not allowed" };
  }

  const lowerName = trimmedName.toLowerCase();
  const hasAllowedExt = allowedExts.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      ok: false,
      error: `File extension does not match declared type (${mimeType})`,
    };
  }

  if (bytes.length === 0) {
    return { ok: false, error: "File is empty" };
  }

  switch (mimeType) {
    case "application/pdf": {
      // %PDF-
      const isPdf =
        bytes.length >= 5 &&
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46 &&
        bytes[4] === 0x2d;
      return isPdf ? { ok: true } : { ok: false, error: "Invalid PDF file signature" };
    }
    case "image/png": {
      // 89 50 4E 47 0D 0A 1A 0A
      const isPng =
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a;
      return isPng ? { ok: true } : { ok: false, error: "Invalid PNG file signature" };
    }
    case "image/jpeg": {
      // FF D8 FF
      const isJpeg =
        bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      return isJpeg ? { ok: true } : { ok: false, error: "Invalid JPEG file signature" };
    }
    case "image/webp": {
      // RIFF....WEBP
      const isWebp =
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50;
      return isWebp ? { ok: true } : { ok: false, error: "Invalid WebP file signature" };
    }
    case "text/plain": {
      // Reject binary null bytes and obvious active HTML/SVG payloads
      const sampleLen = Math.min(bytes.length, 4096);
      for (let i = 0; i < sampleLen; i++) {
        if (bytes[i] === 0x00) {
          return { ok: false, error: "Binary content is not allowed in text files" };
        }
      }
      const head = new TextDecoder("utf-8", { fatal: false }).decode(
        bytes.subarray(0, sampleLen)
      );
      if (/<\s*(script|svg|iframe|object|embed|html|body|img\s+[^>]*onerror)\b/i.test(head)) {
        return { ok: false, error: "Active HTML/script markup is not allowed in text files" };
      }
      return { ok: true };
    }
    default:
      return { ok: false, error: "Unsupported file type" };
  }
}

export function sanitizeUploadFilename(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_").replace(/\.{2,}/g, ".");
  return cleaned.slice(0, 80) || "file";
}
