const MAX_SLUG_LENGTH = 280;

/**
 * Resolves a unique slug when restoring a soft-deleted record.
 * If the original slug is now occupied by another record, appends `-restored-<n>`.
 */
export async function resolveRestoredSlug(
  originalSlug: string,
  isSlugTaken: (candidate: string) => Promise<boolean>
): Promise<string> {
  if (!(await isSlugTaken(originalSlug))) {
    return originalSlug;
  }

  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const suffix = `-restored-${attempt}`;
    const base = originalSlug.slice(0, MAX_SLUG_LENGTH - suffix.length);
    const candidate = `${base}${suffix}`;
    if (!(await isSlugTaken(candidate))) {
      return candidate;
    }
  }

  const fallbackSuffix = `-restored-${Date.now()}`;
  return `${originalSlug.slice(0, MAX_SLUG_LENGTH - fallbackSuffix.length)}${fallbackSuffix}`;
}
