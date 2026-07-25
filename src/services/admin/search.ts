const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeSearchTerm(q?: string) {
  return q?.trim() ?? "";
}

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}

export function escapePostgrestPattern(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export function ilikeFilter(column: string, value: string) {
  return `${column}.ilike.%${escapePostgrestPattern(value)}%`;
}

export function uuidEqFilter(column: string, value: string) {
  return `${column}.eq.${value}`;
}

export function uuidInFilter(column: string, values: string[]) {
  return `${column}.in.(${values.join(",")})`;
}
