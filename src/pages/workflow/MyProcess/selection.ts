interface ApprovalCard {
  workId?: string;
  flowNode?: { batchApprove?: boolean };
}

export function getValidApproveCards<T extends ApprovalCard>(
  selected: readonly ApprovalCard[],
  list: readonly T[],
): T[] {
  const eligible = new Map<string, T>();
  for (const item of list) {
    if (item.workId && item.flowNode?.batchApprove) eligible.set(item.workId, item);
  }

  const result: T[] = [];
  for (const { workId } of selected) {
    if (!workId) continue;
    const item = eligible.get(workId);
    if (item) {
      result.push(item);
      eligible.delete(workId);
    }
  }
  return result;
}

export function formatDoneTypeCount(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  const counts = Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    ),
  );
  const { 3: approved = 0, 4: written = 0, ...rest } = counts;
  return { ...rest, '-1': approved + written };
}
