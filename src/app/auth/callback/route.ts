import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

// Landing point for links in auth emails (confirm signup, magic link, password reset): exchanges the code for a session.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
