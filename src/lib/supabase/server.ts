import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";

/** Server Supabase client bound to the request's auth cookies (respects RLS). */
export const getServerSupabase = cache(async (): Promise<SupabaseClient | null> => {
  if (!isSupabaseConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: middleware refreshes the session instead.
        }
      },
    },
  });
});

/**
 * Verified current user, once per request. getClaims() checks the token's signature: locally
 * when the project uses asymmetric JWT signing keys (no network call), otherwise with Supabase
 * Auth like getUser(). Only id and email are filled in; use getUser() where more is needed.
 */
export const getCurrentUser = cache(async (): Promise<{ supabase: SupabaseClient; user: User } | null> => {
  const supabase = await getServerSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  const user = { id: claims.sub, email: claims.email, app_metadata: claims.app_metadata ?? {}, user_metadata: claims.user_metadata ?? {}, aud: String(claims.aud ?? "authenticated"), created_at: "" } as unknown as User;
  return { supabase, user };
});
