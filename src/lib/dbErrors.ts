/** True if a Postgres unique-constraint violation (23505), even when wrapped by Drizzle (err.cause). */
export function isUniqueViolation(err: unknown): boolean {
  let current: unknown = err;
  for (let i = 0; i < 3 && typeof current === "object" && current !== null; i++) {
    if ((current as { code?: unknown }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
