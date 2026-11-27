import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// Reads cookies through createClient(), so callers render inside <Suspense> (the routes' loading.tsx).

// Instructors and admins can also read certificates, so these queries filter on the owner explicitly.

export async function listCertificates(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("certificates")
    .select("id, code, issued_at, courses(title)")
    .eq("user_id", userId)
    .order("issued_at", { ascending: false });
  if (error) throw new Error(`Could not load your certificates: ${error.message}`);
  return data;
}

/** One certificate with everything the printable page needs, or null if it isn't this user's (or doesn't exist). */
export async function getCertificate(id: string, userId: string) {
  // A malformed id would make Postgres raise instead of returning no rows.
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("certificates")
    .select("id, code, issued_at, courses(title, cover_seed, profiles!courses_instructor_id_fkey(full_name))")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load this certificate: ${error.message}`);
  if (!data?.courses) return null;
  return {
    id: data.id,
    code: data.code,
    issuedAt: data.issued_at,
    courseTitle: data.courses.title,
    coverSeed: data.courses.cover_seed,
    instructorName: data.courses.profiles?.full_name ?? "Krudex instructor",
  };
}
