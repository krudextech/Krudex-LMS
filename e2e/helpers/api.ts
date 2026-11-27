import fs from "node:fs";
import path from "node:path";
import { DEMO_PASSWORD } from "./login";

// Reads only the public URL and anon key (the same ones the browser uses) from .env.local.
function publicEnv() {
  const text = fs.readFileSync(path.resolve(__dirname, "../../.env.local"), "utf8");
  const get = (key: string) => new RegExp(`^${key}=(.*)$`, "m").exec(text)![1].trim();
  return { url: get("NEXT_PUBLIC_SUPABASE_URL"), anon: get("NEXT_PUBLIC_SUPABASE_ANON_KEY") };
}

export async function deleteCoursesViaApi(adminEmail: string, slugPrefix: string) {
  const { url, anon } = publicEnv();
  const headers = { apikey: anon, "Content-Type": "application/json" };
  const session = await (
    await fetch(`${url}/auth/v1/token?grant_type=password`, { method: "POST", headers, body: JSON.stringify({ email: adminEmail, password: DEMO_PASSWORD }) })
  ).json();
  const res = await fetch(`${url}/rest/v1/courses?slug=like.${encodeURIComponent(`${slugPrefix}*`)}`, {
    method: "DELETE",
    headers: { ...headers, Authorization: `Bearer ${session.access_token}` },
  });
  if (!res.ok) throw new Error(`Could not clean up courses: ${res.status} ${await res.text()}`);
}
