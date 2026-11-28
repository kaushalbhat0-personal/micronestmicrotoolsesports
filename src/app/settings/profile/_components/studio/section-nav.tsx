const LINKS = [
  { href: "#studio-personal", label: "Identity" },
  { href: "#studio-game", label: "Game" },
  { href: "#studio-discovery", label: "Discovery" },
  { href: "#bgmi-ownership-verification", label: "Trust" },
  { href: "#studio-account", label: "Account" },
] as const;

export function StudioSectionNav() {
  return (
    <nav aria-label="Identity studio sections" className="lg:hidden">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {LINKS.map((link) => (
          <li key={link.href} className="shrink-0">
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
