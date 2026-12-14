// Auth callback completion (P14-D10 / P29.1).
// Exchanges a PKCE code or recovery token hash, then returns a same-origin
// redirect. Recovery landings set a short-lived gate cookie and strip secrets
// from the destination URL.

import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/redirect";
import {
  isRecoveryNextPath,
  RECOVERY_ERROR_QUERY,
  RECOVERY_GATE_COOKIE,
  RECOVERY_LINK_ERROR,
  RECOVERY_NEXT_PATH,
  recoveryGateCookieOptions,
} from "@/lib/auth/recovery";

function recoveryFailureRedirect(origin: string): NextResponse {
  const url = new URL(RECOVERY_NEXT_PATH, origin);
  url.searchParams.set(RECOVERY_ERROR_QUERY, RECOVERY_LINK_ERROR);
  return NextResponse.redirect(url);
}

function loginFailureRedirect(origin: string, next: string): NextResponse {
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", RECOVERY_LINK_ERROR);
  loginUrl.searchParams.set("next", next);
  return NextResponse.redirect(loginUrl);
}

function recoverySuccessRedirect(origin: string, userId: string): NextResponse {
  const response = NextResponse.redirect(new URL(RECOVERY_NEXT_PATH, origin));
  response.cookies.set(RECOVERY_GATE_COOKIE, userId, recoveryGateCookieOptions());
  return response;
}

async function establishSession(input: {
  code: string | null;
  tokenHash: string | null;
  type: string | null;
}): Promise<{ ok: true; userId: string } | { ok: false }> {
  const client = await createClient();

  if (input.code) {
    const { error } = await client.auth.exchangeCodeForSession(input.code);
    if (error) return { ok: false };
  } else if (input.tokenHash && input.type === "recovery") {
    const { error } = await client.auth.verifyOtp({
      type: "recovery" satisfies EmailOtpType,
      token_hash: input.tokenHash,
    });
    if (error) return { ok: false };
  } else {
    return { ok: false };
  }

  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false };
  return { ok: true, userId: user.id };
}

export async function completeAuthCallback(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const next = safeNextPath(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const recoveryLanding = isRecoveryNextPath(next);

  if (!code && !(tokenHash && type === "recovery")) {
    if (recoveryLanding) {
      return NextResponse.redirect(new URL(RECOVERY_NEXT_PATH, url.origin));
    }
    return NextResponse.redirect(new URL(next, url.origin));
  }

  const established = await establishSession({
    code,
    tokenHash,
    type,
  });

  if (!established.ok) {
    return recoveryLanding
      ? recoveryFailureRedirect(url.origin)
      : loginFailureRedirect(url.origin, next);
  }

  if (recoveryLanding) {
    return recoverySuccessRedirect(url.origin, established.userId);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
