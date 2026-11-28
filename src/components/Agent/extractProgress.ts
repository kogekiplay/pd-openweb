import type { ChatMessagePart } from './types';

export type ExtractionProgress = {
  target: 'doc' | 'image';
  names: string[];
  count: number;
  status: 'running' | 'done';
  failed: number;
};

const SUCCESS = new Set(['success', 'succeed', 'succeeded', 'ok', 'completed']);
function field(source: unknown, name: string): unknown {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(key => key.toLowerCase() === name.toLowerCase());
  return key ? Reflect.get(source, key) : undefined;
}

export function updateExtractionProgress(parts: ChatMessagePart[], eventName: string | undefined, data: unknown) {
  const match = /^(doc|image)-extract-(start|completed)$/.exec(eventName || '');
  const target = match?.[1] === 'doc' ? 'doc' : match?.[1] === 'image' ? 'image' : undefined;
  if (!target) return parts;
  const index = parts.findIndex(
    part => part.kind === 'extract-status' && (part.data as ExtractionProgress)?.target === target,
  );
  const previous = parts[index]?.data as ExtractionProgress | undefined;
  const files = field(data, 'files');
  const names = Array.isArray(files)
    ? files.flatMap(file => {
        const name = field(file, 'name');
        return typeof name === 'string' && name.trim() ? [name] : [];
      })
    : [];
  const done = match?.[2] === 'completed';
  const failed =
    done && Array.isArray(files)
      ? files.filter(file => {
          const status = field(file, 'status');
          return (
            status === false || (typeof status === 'string' && status !== '' && !SUCCESS.has(status.toLowerCase()))
          );
        }).length
      : 0;
  const reportedCount = Number(field(data, 'count')) || 0;
  const progress: ExtractionProgress = {
    target,
    names: names.length ? names : (previous?.names ?? []),
    count: Math.max(reportedCount, Array.isArray(files) ? files.length : 0, previous?.count ?? 0, 1),
    status: done ? 'done' : 'running',
    failed,
  };
  const next = { kind: 'extract-status', data: progress };
  return index === -1 ? [...parts, next] : parts.map((part, i) => (i === index ? next : part));
}

export function settleExtractionProgress(parts: ChatMessagePart[], failed: boolean) {
  return parts.map(part => {
    if (part.kind !== 'extract-status') return part;
    const progress = part.data as ExtractionProgress;
    return progress.status === 'running'
      ? { ...part, data: { ...progress, status: 'done', failed: failed ? progress.count : 0 } }
      : part;
  });
}
