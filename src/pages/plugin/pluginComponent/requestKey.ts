export function getPluginUpdateRequestKey(update: Record<string, unknown>): string {
  return `update:${JSON.stringify(Object.keys(update).sort())}`;
}

export async function runPluginRequest<T>(
  pending: Set<string>,
  key: string,
  request: () => PromiseLike<T>,
): Promise<T | undefined> {
  if (pending.has(key)) return undefined;
  pending.add(key);
  try {
    return await request();
  } finally {
    pending.delete(key);
  }
}
