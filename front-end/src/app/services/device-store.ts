/**
 * Small things kept in this browser for one member, such as saved jobs and what they have already seen.
 * The back end has no place for them yet. Works as an empty store when the browser blocks storage.
 */
export function readStore<T>(name: string, userId: number, fallback: T): T {
  try {
    const kept = localStorage.getItem(`proconnect.${name}.${userId}`);
    return kept ? JSON.parse(kept) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore<T>(name: string, userId: number, value: T): void {
  try {
    localStorage.setItem(`proconnect.${name}.${userId}`, JSON.stringify(value));
  } catch {
    // Private windows and full storage: nothing to keep, nothing to break
  }
}
