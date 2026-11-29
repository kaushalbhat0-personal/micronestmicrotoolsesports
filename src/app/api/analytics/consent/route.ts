import { NextResponse } from "next/server";
import { z } from "zod";
import { setAnalyticsPreference } from "@/features/product-analytics/server/consent";

const bodySchema = z
  .object({
    status: z.enum(["accepted", "declined"]),
  })
  .strict();

export async function POST(request: Request): Promise<Response> {
  let json: unknown;
  try {
    const text = await request.text();
    if (text.length > 512) {
      return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
    }
    json = JSON.parse(text) as unknown;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const result = await setAnalyticsPreference(parsed.data.status);
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
