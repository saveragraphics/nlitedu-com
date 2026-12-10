import { createClient } from "@supabase/supabase-js";

export const ADMIN_EMAIL = "info@nlitedu.com";

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  let serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
  serviceKey = serviceKey.replace(/^["']|["']$/g, "");
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").replace(
    /^["']|["']$/g,
    ""
  );

  return createClient(url, serviceKey || anonKey);
}

export async function verifyAdminRequest(req: Request): Promise<boolean> {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) return false;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").replace(
      /^["']|["']$/g,
      ""
    );
    const supabase = createClient(url, anonKey);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) return false;
    return user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  } catch {
    return false;
  }
}
