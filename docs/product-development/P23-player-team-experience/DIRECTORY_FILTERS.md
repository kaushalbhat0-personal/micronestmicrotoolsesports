# P23-B — Directory filters

## Shared component

`src/components/shared/directory-filter-disclosure.tsx`

- Mobile toggle (`lg:hidden`), chevron ▾, `aria-expanded` / `aria-controls`
- Escape closes; focuses first control when opened
- Desktop (`lg+`): panel always visible
- `countActiveFilters()` for active badge

## Wired directories

Players, teams, tournaments, organisers, news, tools.

Organisations/brands remain launch-deferred (no public discovery).

## Unchanged

Filter field names, GET actions, query parsers, backend search semantics.
