import { createAdminClient } from "./supabase/admin";

export const ASSET_BUCKET = "profile-assets";
const MAX_IMAGE_BYTES = 1_500_000;

/** Stores a data: URL image sent by the public designer and returns its public URL. */
export async function saveImage(
  db: ReturnType<typeof createAdminClient>,
  value: unknown,
  path: string,
): Promise<{ url?: string; error?: string }> {
  if (typeof value !== "string" || !value) return {};
  const match = value.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return { error: "One of the uploaded images is invalid. Please upload the image again." };
  const mime = match[1];
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    return { error: "An image is too large after optimization. Please choose a smaller image." };
  }
  const extension = mime === "image/webp" ? "webp" : mime === "image/png" ? "png" : "jpg";
  const objectPath = `${path}.${extension}`;
  const { error } = await db.storage.from(ASSET_BUCKET).upload(objectPath, bytes, {
    contentType: mime,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return { error: `Could not save an uploaded image: ${error.message}` };
  return { url: db.storage.from(ASSET_BUCKET).getPublicUrl(objectPath).data.publicUrl };
}
