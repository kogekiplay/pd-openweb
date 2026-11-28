const pending = new Set<string>();

export async function runRecordDeletion(worksheetId: string, rowId: string, remove: () => Promise<void>) {
  const key = JSON.stringify([worksheetId, rowId]);
  if (pending.has(key)) return;
  pending.add(key);
  try {
    await remove();
  } finally {
    pending.delete(key);
  }
}
