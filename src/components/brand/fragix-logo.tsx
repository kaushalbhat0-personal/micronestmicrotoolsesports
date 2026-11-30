// Official FRAGIX logo — original artwork only.
// Asset: public/assets/Logo/Fragix Logo.png (2000² RGBA, transparent).
// Do not crop, recolour, or redraw. Favicon remains src/app/icon.svg interim.

import Image from "next/image";
import { cn } from "@/lib/cn";
import { siteConfig } from "@/config/site";

/**
 * Public path for the approved master logo (file: public/assets/Logo/Fragix Logo.png).
 * Pass the unencoded path to next/image so the optimizer encodes once (%20).
 * Browser URL equivalent: /assets/Logo/Fragix%20Logo.png
 */
export const FRAGIX_LOGO_SRC = "/assets/Logo/Fragix Logo.png";
export const FRAGIX_LOGO_HREF = "/assets/Logo/Fragix%20Logo.png";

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
      sizes={`${px}px`}
      className={cn("h-auto w-auto object-contain", className)}
      style={{ width: px, height: px }}
    />
  );
}
