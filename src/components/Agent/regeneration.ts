interface RegenerateMessage {
  id: string;
  role: string;
  messageId?: string | undefined;
  agentName?: string;
}

const UNSUPPORTED_AGENTS = new Set([
  'build-app-agent',
  'create-app-plan-streaming',
  'app-plan-builder',
  'app-plan-builder-public',
  'app-build-summary',
  'app-data-agent',
]);

export function canRegenerateMessage(message: RegenerateMessage | undefined) {
  return Boolean(
    message?.role === 'assistant' &&
    message.messageId &&
    (!message.agentName || (!UNSUPPORTED_AGENTS.has(message.agentName) && !message.agentName.endsWith('-sub-agent'))),
  );
}

export function findRegenerationTarget<T extends RegenerateMessage>(messages: readonly T[], id: string) {
  const index = messages.findIndex(message => message.id === id);
  const target = messages[index];
  if (!target?.messageId || !canRegenerateMessage(target)) return undefined;
  return { target, messageId: target.messageId, index, snapshotTail: messages.slice(index) };
}

export function restoreRegeneration<T extends RegenerateMessage>(
  messages: T[],
  id: string,
  snapshotTail: readonly T[],
) {
  const index = messages.findIndex(message => message.id === id);
  return index < 0 ? messages : [...messages.slice(0, index), ...snapshotTail];
}

function field(source: unknown, name: string): unknown {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(key => key.toLowerCase() === name.toLowerCase());
  return key ? Reflect.get(source, key) : undefined;
}

export function isAgentSessionMissing(error: unknown) {
  const response = field(error, 'response');
  const data = field(error, 'data') || field(response, 'data') || error;
  const code = field(data, 'errorCode');
  return (
    code === 'session_not_found' ||
    (code !== 'message_not_found' && (field(error, 'status') ?? field(response, 'status')) === 404)
  );
}
