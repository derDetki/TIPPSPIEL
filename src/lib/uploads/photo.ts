import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 5 * 1024 * 1024;

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type UploadResult =
  | { ok: true; url: string }
  | { ok: false; error: "missing" | "type" | "size" };

async function saveImageUpload(
  file: File | null | undefined,
  userId: string,
  subdir: "photos" | "avatars",
): Promise<UploadResult> {
  if (!file || file.size === 0) {
    return { ok: false, error: "missing" };
  }
  if (!ALLOWED.has(file.type)) {
    return { ok: false, error: "type" };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "size" };
  }

  const ext = EXT[file.type] ?? "jpg";
  const name = `${userId}-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", subdir);
  await mkdir(dir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, name), buffer);

  return { ok: true, url: `/uploads/${subdir}/${name}` };
}

export async function saveFunnyPhoto(
  file: File | null | undefined,
  userId: string,
): Promise<UploadResult> {
  return saveImageUpload(file, userId, "photos");
}

export async function saveAvatarImage(
  file: File | null | undefined,
  userId: string,
): Promise<UploadResult> {
  return saveImageUpload(file, userId, "avatars");
}

/** Best-effort delete for local upload URLs under /uploads/... */
export async function deleteLocalUpload(url: string | null | undefined) {
  if (!url || !url.startsWith("/uploads/")) return;
  const relative = url.replace(/^\//, "");
  const full = path.join(process.cwd(), "public", relative);
  try {
    await unlink(full);
  } catch {
    // ignore missing files
  }
}
