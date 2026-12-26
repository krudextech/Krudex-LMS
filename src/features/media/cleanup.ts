import type { createClient } from "@/lib/supabase/server";
import type { PrivateBucket, PublicBucket } from "@/lib/storage";

type Client = Awaited<ReturnType<typeof createClient>>;
type Bucket = PublicBucket | PrivateBucket;

/**
 * Deletes files nothing refers to any more. The database change has already succeeded, so a failure here only leaves
 * an unused file behind: it is logged and never shown to the user. Storage RLS limits this to files the caller owns.
 */
export async function removeFiles(supabase: Client, bucket: Bucket, paths: (string | null | undefined)[]): Promise<void> {
  const files = paths.filter((p): p is string => Boolean(p));
  if (files.length === 0) return;
  const { error } = await supabase.storage.from(bucket).remove(files);
  if (error) console.error(`[storage] could not remove ${files.length} file(s) from ${bucket}: ${error.message}`);
}

/** Paths of the files directly inside a folder. */
export async function listFiles(supabase: Client, bucket: Bucket, folder: string): Promise<string[]> {
  const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
  if (error) console.error(`[storage] could not list ${bucket}/${folder}: ${error.message}`);
  // Folders are listed too, without an id.
  return (data ?? []).filter((f) => f.id).map((f) => `${folder}/${f.name}`);
}
