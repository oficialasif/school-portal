import { z } from "zod";

/**
 * Validates that an optional external attachment link (e.g. Google Drive, OneDrive, Dropbox)
 * uses strictly https:// in production (or http:// for local dev) to block javascript:/data: XSS URLs.
 */
export const safeAttachmentUrlSchema = z
  .string()
  .trim()
  .max(500, "Link is too long")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        if (parsed.protocol === "https:") return true;
        return process.env.NODE_ENV !== "production" && parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid https:// link (e.g. Google Drive share link)" }
  )
  .optional()
  .or(z.literal(""));
