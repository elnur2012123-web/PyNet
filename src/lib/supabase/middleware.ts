import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";

/**
 * Routes that require a signed-in user (when Supabase is configured).
 * Learning itself needs an account; the home page, pricing, the course
 * overview (/learn), the leaderboard and public profiles stay open.
 */
export const PROTECTED_PREFIXES = [
  "/dashboard", "/learn/", "/practice", "/quizzes", "/playground", "/tutor", "/errors",
  "/achievements", "/onboarding", "/billing", "/friends", "/settings", "/updates", "/admin", "/banned", "/suggest",
];
/** Pages a banned user may still open. */
const BAN_EXEMPT = ["/banned", "/terms", "/privacy", "/auth", "/api"];
/** Auth pages a signed-in user should not see. */
export const AUTH_PAGES = ["/signin", "/signup", "/forgot-password"];

/**
 * "Not banned" is remembered for 2 minutes in a signed cookie, so the ban check doesn't cost a
 * database round trip on every click. The signature (HMAC with a server-only secret) is bound to
 * the user id and the expiry time, so it can't be forged or reused by another account.
 */
const BAN_OK_COOKIE = "pn-ok";
const BAN_OK_SECONDS = 120;
const enc = new TextEncoder();
let keyPromise: Promise<CryptoKey> | null = null;
function signingKey() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.CRON_SECRET;
  if (!secret) return null;
  keyPromise ??= crypto.subtle.importKey("raw", enc.encode(`ban-ok:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return keyPromise;
}
const b64url = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function signBanOk(userId: string) {
  const key = signingKey();
  if (!key) return null;
  const exp = Math.floor(Date.now() / 1000) + BAN_OK_SECONDS;
  const sig = await crypto.subtle.sign("HMAC", await key, enc.encode(`${userId}.${exp}`));
  return `${exp}.${b64url(sig)}`;
}
async function banOkValid(userId: string, value: string | undefined) {
  const key = signingKey();
  if (!key || !value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const expected = await crypto.subtle.sign("HMAC", await key, enc.encode(`${userId}.${exp}`));
  return b64url(expected) === sig;
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refreshes an expired session token if needed, and verifies it. With asymmetric JWT signing
  // keys this happens locally (no network call); otherwise it asks Supabase Auth like getUser().
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? { id: data.claims.sub } : null;
  const path = request.nextUrl.pathname;

  if (!user && PROTECTED_PREFIXES.some((p) => (p.endsWith("/") ? path.startsWith(p) : path === p || path.startsWith(p + "/")))) {
    const url = request.nextUrl.clone();
    url.pathname = "/signup";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  // Banned users can only see the "banned" page (and legal pages / sign-out).
  if (user && !BAN_EXEMPT.some((p) => path === p || path.startsWith(p + "/")) && !(await banOkValid(user.id, request.cookies.get(BAN_OK_COOKIE)?.value))) {
    const { data: mod } = await supabase.rpc("my_moderation");
    const row = Array.isArray(mod) ? mod[0] : mod;
    if (row?.banned) {
      const url = request.nextUrl.clone();
      url.pathname = "/banned";
      url.search = "";
      const res = NextResponse.redirect(url);
      res.cookies.delete(BAN_OK_COOKIE);
      return res;
    }
    const ok = await signBanOk(user.id);
    if (ok) response.cookies.set(BAN_OK_COOKIE, ok, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: BAN_OK_SECONDS });
  }
  if (user && AUTH_PAGES.includes(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}
