import { completeAuthCallback } from "@/lib/auth/callback";

// Email-confirmation / recovery / OAuth callback (P14-D10 / P29.1).
// Completes the `?code=` or recovery `token_hash` exchange server-side so
// httpOnly cookies are set, then redirects to a validated same-origin `next`.
export async function GET(request: Request) {
  return completeAuthCallback(request);
}
