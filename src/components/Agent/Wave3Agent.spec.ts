const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const {
  ROOT,
  readSource,
  transformFileSync,
}: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');
const { canRegenerateMessage, findRegenerationTarget, isAgentSessionMissing, restoreRegeneration } =
  require('./regeneration.ts') as typeof import('./regeneration');
const { settleExtractionProgress, updateExtractionProgress } =
  require('./extractProgress.ts') as typeof import('./extractProgress');

function load<T>(file: string, imports: Record<string, unknown>, globals: Record<string, unknown> = {}): T {
  const code = transformFileSync(`${ROOT}/${file}`)?.code;
  assert.ok(code);
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', '_l', ...Object.keys(globals), code)(
    (name: string) => (name in imports ? imports[name] : require(name)),
    mod,
    mod.exports,
    (value: string) => value,
    ...Object.values(globals),
  );
  return mod.exports as T;
}

test('regeneration targets the picked assistant and restores the entire truncated tail', () => {
  const history = [
    { id: 'q', role: 'user', messageId: 'sq' },
    { id: 'a', role: 'assistant', messageId: 'sa', agentName: 'ask-app-agent' },
    { id: 'q2', role: 'user', messageId: 'sq2' },
    { id: 'a2', role: 'assistant', messageId: 'sa2' },
  ];
  const selection = findRegenerationTarget(history, 'a');
  assert.ok(selection);
  assert.equal(selection.messageId, 'sa');
  assert.equal(selection.index, 1);
  assert.deepEqual(restoreRegeneration(history.slice(0, 2), 'a', selection.snapshotTail), history);
  assert.equal(findRegenerationTarget(history, 'q'), undefined);
  assert.equal(canRegenerateMessage({ ...selection.target, agentName: 'app-data-agent' }), false);
  assert.equal(canRegenerateMessage({ ...selection.target, agentName: 'data-sub-agent' }), false);
  assert.equal(isAgentSessionMissing({ status: 404 }), true);
  assert.equal(isAgentSessionMissing({ response: { status: 404, data: { errorCode: 'message_not_found' } } }), false);
  assert.equal(isAgentSessionMissing({ data: { ErrorCode: 'session_not_found' } }), true);
  assert.equal(isAgentSessionMissing({ status: 503 }), false);
});

test('regenerate stream sends only identifiers and keeps completion and failure codes', async () => {
  const requestBodies: unknown[] = [];
  let frame = 'event: completed\ndata: {"MessageId":"new-answer","TraceId":"trace-id"}\n\n';
  const sessionPage = { items: [], hasMore: true };
  const { fetchAgentSessions, requestAgentStream } = load<{
    fetchAgentSessions(args: object): Promise<unknown>;
    requestAgentStream(args: object, options: { onEvent(event: unknown): void }): Promise<void>;
  }>('src/components/Agent/agentService.ts', {
    'src/api/agent': {
      agentExecuteStream: (args: unknown) => {
        requestBodies.push(args);
        return Promise.resolve(new Response(frame));
      },
    },
    './anonymous': {},
    './shareService': { fetchAgentSessionPage: async () => sessionPage },
    './ui/embed/protocol': {},
    './workParts': {},
  });
  assert.strictEqual(await fetchAgentSessions({ page: 2, size: 50 }), sessionPage);
  const events: unknown[] = [];
  const request = {
    sessionId: 'session',
    projectId: 'project',
    regenerateFromMessageId: 'old-answer',
    message: 'ignored',
    attachments: [{ name: 'ignored' }],
  };
  await requestAgentStream(request, { onEvent: event => events.push(event) });
  assert.deepEqual(requestBodies[0], {
    sessionId: 'session',
    projectId: 'project',
    regenerateFromMessageId: 'old-answer',
  });
  assert.match(JSON.stringify(events[0]), /"messageId":"new-answer"/);
  assert.match(JSON.stringify(events[0]), /"traceId":"trace-id"/);
  frame = 'event: error\ndata: {"ErrorCode":"message_not_found","ErrorMessage":"gone"}\n\n';
  await assert.rejects(
    requestAgentStream(request, {
      onEvent() {
        assert.fail('error is terminal');
      },
    }),
    /message_not_found/,
  );
});

test('doc and image extraction keep independent filenames and failures', () => {
  const started = updateExtractionProgress([], 'doc-extract-start', {
    Files: [{ Name: 'policy.pdf' }, { Name: 'brief.docx' }],
  });
  const mixed = updateExtractionProgress(started, 'image-extract-start', { files: [{ name: 'photo.png' }] });
  const completed = updateExtractionProgress(mixed, 'doc-extract-completed', {
    files: [{ status: 'success' }, { status: 'failed' }],
  });
  assert.deepEqual(completed[0]?.data, {
    target: 'doc',
    names: ['policy.pdf', 'brief.docx'],
    count: 2,
    status: 'done',
    failed: 1,
  });
  assert.deepEqual(completed[1]?.data, {
    target: 'image',
    names: ['photo.png'],
    count: 1,
    status: 'running',
    failed: 0,
  });
  assert.deepEqual(settleExtractionProgress(completed, true)[1]?.data, {
    target: 'image',
    names: ['photo.png'],
    count: 1,
    status: 'done',
    failed: 1,
  });
  assert.strictEqual(updateExtractionProgress(completed, 'text-delta', {}), completed);
});

test('underfilled history views request another page and saved help opens its own agent', () => {
  const { needsAnotherPage } = load<{ needsAnotherPage(info?: object): boolean }>(
    'src/ming-ui/hooks/useAutoLoadUntilScrollable.ts',
    {},
  );
  assert.equal(needsAnotherPage(undefined), false);
  assert.equal(needsAnotherPage({ clientHeight: 0, maxScrollTop: 0 }), false);
  assert.equal(needsAnotherPage({ clientHeight: 400, maxScrollTop: 20 }), true);
  assert.equal(needsAnotherPage({ clientHeight: 400, maxScrollTop: 21 }), false);
  const { default: HelpAgentChat } = load<{ default: React.ComponentType }>(
    'src/components/Mingo/HelpAgentChat.tsx',
    {
      'src/components/Agent': ({ runtime }: { runtime: Record<string, unknown> }) =>
        React.createElement('div', { 'data-runtime': JSON.stringify(runtime) }),
      'src/components/Agent/agentService': {
        HELP_AGENT_NAME: 'help-agent',
        getSavedHelpAgentSessionId: () => 'help-session',
      },
      './ChatBot/components/MingoWelcome': () => null,
    },
    { window: {} },
  );
  const html = renderToStaticMarkup(React.createElement(HelpAgentChat));
  assert.match(html, /help-agent/);
  assert.match(html, /help-session/);
  assert.match(
    readSource(ROOT, 'src/pages/PageHeader/components/CommonUserHandle/HelpCollection.tsx'),
    /isOverseas \|\| window\.platformENV\.isLocal/,
  );
});
