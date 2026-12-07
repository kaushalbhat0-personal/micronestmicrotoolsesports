/**
 * Private BGMI ownership evidence preview.
 * Evidence is verification material, not a player avatar.
 * Keep the original aspect ratio with object-contain in a landscape stage.
 */

export function EvidenceImagePreview({
  src,
  alt,
  openLabel,
}: {
  src: string;
  alt: string;
  openLabel: string;
}) {
  return (
    <figure className="mt-2 w-full min-w-0">
      <div className="flex min-h-[10rem] w-full items-center justify-center bg-arena-950 sm:aspect-[16/9]">
        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed evidence URL */}
        <img
          src={src}
          alt={alt}
          className="max-h-[70vh] w-full object-contain object-center"
        />
      </div>
      <figcaption className="mt-2">
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-[44px] items-center text-xs font-medium text-accent-300 underline underline-offset-2"
        >
          {openLabel}
        </a>
      </figcaption>
    </figure>
  );
}
