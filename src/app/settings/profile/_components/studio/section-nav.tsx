const LINKS = [
  { href: "#studio-personal", label: "Identity" },
  { href: "#studio-game", label: "Game" },
  { href: "#studio-discovery", label: "Discovery" },
  { href: "#bgmi-ownership-verification", label: "Trust" },
  { href: "#studio-account", label: "Account" },
] as const;

/** Mobile/tablet section jump links — wraps instead of horizontal scroll (P19). */
export function StudioSectionNav() {
  return (
    <nav aria-label="Identity studio sections" className="md:hidden">
      <ul className="flex flex-wrap gap-2">
        {LINKS.map((link) => (
          <li key={link.href} className="min-w-0">
            <a
              href={link.href}
              className="inline-flex min-h-[44px] items-center rounded-[4px] border border-arena-line bg-arena-900 px-3 text-xs font-semibold tracking-wide text-steel-100 uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
