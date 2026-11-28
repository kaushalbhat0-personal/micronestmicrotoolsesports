/** Count defined filter values for directory disclosure badges (server-safe). */
export function countActiveFilters(filters: object): number {
  return Object.values(filters).filter(
    (value) => value !== undefined && value !== null && value !== "",
  ).length;
}
