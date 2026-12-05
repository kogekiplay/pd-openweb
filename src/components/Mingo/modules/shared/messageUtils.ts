type TimeValue = string | number | null | undefined;
type ModelPart = { type: string; text?: string; failed?: boolean; ownerMessageId?: string; [key: string]: unknown };
type ToolCall = { id?: string; [key: string]: unknown };
export type RawChatMessage = {
  id?: string;
  role?: string;
  content?: string | ModelPart[] | null;
  ctime?: TimeValue;
  instanceId?: string;
  workId?: string | null;
  media?: unknown;
  hasSubmit?: boolean;
  metadata?: { id?: string; price?: number; failed?: boolean; errorMessage?: string };
  reasoning_content?: string;
  failed?: boolean;
  tool_calls?: ToolCall[];
  tool_map?: Record<string, string>;
};

type FilterToolCalls = (calls: ToolCall[]) => ToolCall[];
export type ChatPart = ModelPart;

function timestamp(value: TimeValue) {
  if (typeof value === 'number') return value;
  return value ? Date.parse(value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')) : NaN;
}

export function sortMessagesByCtimeAsc<T extends { ctime?: TimeValue }>(
  messages: readonly T[] = [],
  fallbackDirection: 'asc' | 'desc' = 'asc',
): T[] {
  let direction = fallbackDirection;
  let previous = NaN;
  for (const message of messages) {
    const next = timestamp(message.ctime);
    if (!Number.isFinite(next)) continue;
    if (Number.isFinite(previous) && previous !== next) {
      direction = previous > next ? 'desc' : 'asc';
      break;
    }
    previous = next;
  }
  const ordered = [...messages];
  if (direction === 'desc') ordered.reverse();
  return ordered.sort((a, b) => timestamp(a.ctime) - timestamp(b.ctime) || 0);
}

export function readConversationHistory(value: unknown) {
  if (Array.isArray(value)) return { unavailable: false, list: value as RawChatMessage[] };
  const status: unknown = value && typeof value === 'object' ? Reflect.get(value, 'status') : undefined;
  const data: unknown = value && typeof value === 'object' ? Reflect.get(value, 'data') : undefined;
  return { unavailable: status === 0 || status === '0', list: Array.isArray(data) ? (data as RawChatMessage[]) : [] };
}

function failed(message: RawChatMessage) {
  return Boolean(message.failed ?? message.metadata?.failed);
}

function messageParts(message: RawChatMessage, filterToolCalls: FilterToolCalls, ownerMessageId: string): ModelPart[] {
  const content: ModelPart[] = Array.isArray(message.content)
    ? message.content.filter(part => part && (part.type !== 'text' || typeof part.text === 'string'))
    : message.content
      ? [{ type: 'text', text: message.content }]
      : [];
  const reasoning = message.reasoning_content;
  if (typeof reasoning === 'string' && reasoning.trim()) content.unshift({ type: 'reasoning', text: reasoning });
  const tools = filterToolCalls(message.tool_calls || []);
  if (tools.length) {
    content.push({
      type: 'tool_calls',
      toolCalls: tools.map(tool => ({ function: tool, toolName: tool.id ? message.tool_map?.[tool.id] : undefined })),
    });
  }
  return content.map(part => ({ ...part, ownerMessageId, ...(failed(message) ? { failed: true } : {}) }));
}

export function formatChatHistory(messages: readonly RawChatMessage[], filterToolCalls: FilterToolCalls) {
  let turn = 0;
  let lastWorkId: string | undefined;
  const groups = new Map<string, { message: RawChatMessage; id: string }[]>();
  messages.forEach((message, index) => {
    const id = message.id || message.metadata?.id || `message-${index}`;
    if (message.role === 'user') {
      turn += 1;
      lastWorkId = undefined;
    } else if (message.role === 'assistant') {
      lastWorkId = message.workId || lastWorkId || id;
    }
    const workId = message.role === 'user' ? `user:${id}` : `assistant:${message.workId || lastWorkId || id}`;
    const key = `${turn}:${workId}`;
    const items = groups.get(key) || [];
    items.push({ message, id });
    groups.set(key, items);
  });

  return Array.from(groups.values()).flatMap(items => {
    const first = items[0];
    if (!first) return [];
    const assistant = items.filter(({ message }) => message.role === 'assistant');
    const errors = items.flatMap(({ message, id }) => {
      if (message.role !== 'system' || !failed(message)) return [];
      const text =
        (typeof message.content === 'string' ? message.content.trim() : '') || message.metadata?.errorMessage;
      return text ? [{ type: 'text', text, failed: true, ownerMessageId: id }] : [];
    });
    const parts = assistant.flatMap(({ message, id }) => messageParts(message, filterToolCalls, id));
    const base = assistant.find(({ id }) => parts.some(part => part.ownerMessageId === id)) || assistant[0] || first;
    const isUser = first.message.role === 'user';
    const content = isUser ? first.message.content || '' : [...parts, ...errors];
    if (!content.length && !base.message.media) return [];
    const { metadata, instanceId, workId, media, hasSubmit, ctime } = base.message;
    const price =
      Math.round(assistant.reduce((sum, { message }) => sum + (Number(message.metadata?.price) || 0), 0) * 1e6) / 1e6;
    return [
      {
        id: metadata?.id || base.id,
        role: isUser ? 'user' : 'assistant',
        content,
        instanceId,
        workId,
        media,
        hasSubmit,
        modelMessageId: metadata?.id,
        time: ctime,
        ...(price ? { price } : {}),
      },
    ];
  });
}

export function appendProgressPart<
  T extends { role?: string; content?: string | ModelPart[]; modelMessageId?: string },
>(messages: T[], kind: 'reasoning' | 'work-phase', text: string, ownerMessageId?: string): T[] {
  const current = messages.length > 0 ? messages[messages.length - 1] : undefined;
  if (!text || current?.role !== 'assistant') return messages;
  const parts = Array.isArray(current.content)
    ? current.content.filter(part => part.type !== 'text' || part.text)
    : current.content
      ? [{ type: 'text', text: current.content }]
      : [];
  const last = parts.length > 0 ? parts[parts.length - 1] : undefined;
  const next = { type: kind, text, ...(ownerMessageId ? { ownerMessageId } : {}) };
  const append = last?.type === kind && last.ownerMessageId === ownerMessageId;
  const content =
    append && last ? [...parts.slice(0, -1), { ...next, text: (last.text || '') + text }] : [...parts, next];
  return [...messages.slice(0, -1), { ...current, content }];
}

export function foldWorkParts(parts: readonly ModelPart[]): ModelPart[] {
  const owner = [...parts].reverse().find(part => !part.failed)?.ownerMessageId;
  const answerStart = owner ? parts.findIndex(part => part.ownerMessageId === owner) : 0;
  const workEnd = parts.reduce(
    (end, part, index) => (part.type === 'reasoning' || part.type === 'tool_calls' ? index + 1 : end),
    0,
  );
  const split = Math.max(answerStart, workEnd);
  return split > 0 ? [{ type: 'work-phase', children: parts.slice(0, split) }, ...parts.slice(split)] : [...parts];
}
