/** Two parts of a list as one, each entry once, in the order they were made. The second part has the last word. */
export function together<T extends { id: number }>(some: T[], others: T[]): T[] {
  const byId = new Map([...some, ...others].map((each): [number, T] => [each.id, each]));
  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}
