import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { clientEventInputSchema } from "@/features/product-analytics/schemas/events";
import { recordProductEvent } from "@/features/product-analytics/server/record-event";
import type { AnalyticsEventName } from "@/features/product-analytics/domain/taxonomy";

export async function POST(request: Request): Promise<Response> {
  let text: string;
  try {
    text = await request.text();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  if (text.length > 4096) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(text) as unknown;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const parsed = clientEventInputSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  const result = await recordProductEvent({
    eventName: parsed.data.event_name as AnalyticsEventName,
    properties: parsed.data.properties,
    occurredAtIso: parsed.data.occurred_at,
    idempotencyKey: parsed.data.idempotency_key,
    sessionClient: client,
    userId: user?.id ?? null,
  });

  if (!result.ok) {
    const status =
      result.reason === "no_consent"
        ? 204
        : result.reason === "rate_limited"
          ? 429
          : result.reason === "invalid"
            ? 400
            : 503;
    // 204 for no consent: silent success-from-UX perspective (no collection).
    if (status === 204) {
      return new NextResponse(null, { status: 204 });
    }
    return NextResponse.json({ ok: false, error: result.reason }, { status });
  }

  return NextResponse.json({ ok: true }, { status: 202 });
}
