// Official FRAGIX logo — original artwork only.
// Master file kept at: public/assets/Logo/Fragix Logo.png (2000² RGBA, transparent).
// Public URL must be space-free: Vercel returns 404 for `/assets/Logo/Fragix%20Logo.png`.
// Served twin (identical SHA-256): public/assets/Logo/fragix-logo.png
// Do not crop, recolour, or redraw. Favicon remains src/app/icon.svg interim.

import Image from "next/image";
import { cn } from "@/lib/cn";
import { siteConfig } from "@/config/site";

/**
 * Stable public path for the approved master logo.
 * Identical bytes to `public/assets/Logo/Fragix Logo.png`.
 * Do not use the spaced filename in runtime `src` — it 404s on Vercel.
 */
export const FRAGIX_LOGO_SRC = "/assets/Logo/fragix-logo.png";
/** @deprecated Spaced path — kept for docs/audit only; do not fetch at runtime. */
export const FRAGIX_LOGO_LEGACY_HREF = "/assets/Logo/Fragix%20Logo.png";
export const FRAGIX_LOGO_HREF = FRAGIX_LOGO_SRC;

export const FRAGIX_LOGO_INTRINSIC = {
  width: 2000,
  height: 2000,
} as const;

export type FragixLogoSize = "xs" | "sm" | "md" | "lg";

const SIZE_PX: Record<FragixLogoSize, number> = {
  xs: 28,
  sm: 36,
  md: 48,
  lg: 64,
};

export function FragixLogo({
  size = "sm",
  priority = false,
  className,
  alt = siteConfig.name,
}: {
  size?: FragixLogoSize;
  priority?: boolean;
  className?: string;
  /** Pass empty string when a visible text label already names the brand. */
  alt?: string;
}) {
  const px = SIZE_PX[size];
  return (
    <Image
      src={FRAGIX_LOGO_SRC}
      alt={alt}
      width={FRAGIX_LOGO_INTRINSIC.width}
      height={FRAGIX_LOGO_INTRINSIC.height}
      priority={priority}
      // Brand mark: serve the official PNG as-is (no optimizer re-encode/recolour).
      unoptimized
      sizes={`${px}px`}
      className={cn("h-auto w-auto object-contain", className)}
      style={{ width: px, height: px }}
    />
  );
}
