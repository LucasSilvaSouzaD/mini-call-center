/**
 * Faz uma tarefa por item, com no máximo `lines` ao mesmo tempo.
 * Runs one task per item, with at most `lines` at the same time.
 */
export async function runWithLines<T, R>(
  items: readonly T[],
  lines: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  if (!Number.isInteger(lines) || lines < 1) throw new RangeError('lines must be at least 1');
  const results: R[] = [];
  for (let i = 0; i < items.length; i += lines) {
    const group = items.slice(i, i + lines);
    results.push(...(await Promise.all(group.map(task))));
  }
  return results;
}
