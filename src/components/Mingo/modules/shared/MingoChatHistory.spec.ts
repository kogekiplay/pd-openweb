const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const {
  ROOT,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const { sortMessagesByCtimeAsc, readConversationHistory, appendProgressPart, formatChatHistory, foldWorkParts } =
  require('./messageUtils.ts') as typeof import('./messageUtils');
const { getSavedTurnPrice, applyStreamCredit, applySavedCredit } =
  require('../WorkflowChatBot/creditPrice.ts') as typeof import('../WorkflowChatBot/creditPrice');

test('descending history preserves same-second question and reply order between work groups', () => {
  const list = [
    { id: 'b2', role: 'assistant', ctime: 3, content: 'B2', metadata: { id: 'b2', price: 0.2 } },
    { id: 'b1', role: 'assistant', ctime: 3, content: 'B1', metadata: { id: 'b1', price: 0.1 } },
    { id: 'u2', role: 'user', ctime: 3, content: 'U2' },
    { id: 'a2', role: 'assistant', ctime: 2, content: 'A2', metadata: { id: 'a2', price: 0.03 } },
    { id: 'a1', role: 'assistant', ctime: 2, content: 'A1', metadata: { id: 'a1', price: 0.02 } },
    { id: 'u1', role: 'user', ctime: 2, content: 'U1' },
  ];
  const ordered = sortMessagesByCtimeAsc(list, 'desc');
  assert.deepEqual(
    ordered.map(item => item.id),
    ['u1', 'a1', 'a2', 'u2', 'b1', 'b2'],
  );
  assert.deepEqual(sortMessagesByCtimeAsc(ordered, 'desc'), ordered);
  const formatted = formatChatHistory(ordered, tools => tools);
  assert.deepEqual(
    formatted.map(item => [item.id, item.price]),
    [
      ['u1', undefined],
      ['a1', 0.05],
      ['u2', undefined],
      ['b1', 0.3],
    ],
  );
  assert.equal(getSavedTurnPrice(list, 'a2'), 0.05);
  assert.equal(getSavedTurnPrice(list, 'b1'), 0.3);
  assert.equal(getSavedTurnPrice(list.slice(0, 3), 'b1'), 0.3);
  const delayed = [
    { id: 'first-answer', role: 'assistant', modelMessageId: 'a2', price: 0 },
    { id: 'next-answer', role: 'assistant', modelMessageId: 'b1', price: 0 },
  ];
  assert.deepEqual(applySavedCredit(delayed, list, 'first-answer').map(item => item.price), [0.05, 0]);
  const asking = [
    { id: 'old', role: 'assistant', price: 4 },
    { id: 'latest', role: 'user' },
  ];
  assert.strictEqual(applyStreamCredit(asking, 'absent', 2), asking);
});

test('only a status-zero envelope means the conversation is unavailable', () => {
  assert.deepEqual(readConversationHistory({ status: 0, data: [] }), { unavailable: true, list: [] });
  assert.equal(readConversationHistory({ status: '0', data: [] }).unavailable, true);
  for (const value of [null, [], { status: 1, data: [] }, { status: 2, data: [] }, { status: null }]) {
    assert.equal(readConversationHistory(value).unavailable, false);
  }
});

test('reasoning, work activity and failure remain scoped to their model message', () => {
  const history = formatChatHistory(
    [
      { id: 'q', role: 'user', content: 'Question' },
      { id: 't', role: 'assistant', workId: 'turn', content: null, reasoning_content: 'First analysis' },
      { id: 'a', role: 'assistant', workId: 'turn', content: 'Reply', reasoning_content: 'Second analysis' },
      { id: 'e', role: 'system', workId: 'turn', metadata: { failed: true, errorMessage: 'Interrupted' } },
    ],
    tools => tools,
  );
  const parts = history[1]?.content;
  assert.ok(Array.isArray(parts));
  assert.deepEqual(
    parts.map(part => [part.type, part.text, part.failed]),
    [
      ['reasoning', 'First analysis', undefined],
      ['reasoning', 'Second analysis', undefined],
      ['text', 'Reply', undefined],
      ['text', 'Interrupted', true],
    ],
  );
  assert.equal(foldWorkParts(parts)[0]?.type, 'work-phase');
  const errorOnly = formatChatHistory([{ role: 'system', failed: true, content: 'No answer' }], tools => tools);
  assert.equal(errorOnly[0]?.role, 'assistant');
  const current = [{ role: 'assistant', content: '' }] as {
    role: string;
    content: string | import('./messageUtils').ChatPart[];
  }[];
  const first = appendProgressPart(current, 'reasoning', 'One ');
  const second = appendProgressPart(first, 'reasoning', 'two');
  assert.deepEqual(second[0]?.content, [{ type: 'reasoning', text: 'One two' }]);
  assert.equal(appendProgressPart(second, 'work-phase', 'Looking up')[0]?.content.length, 2);
});

test('public attachment cards keep the file and have no preview click handler', () => {
  const code = transformFileSync(`${ROOT}/src/components/Mingo/ChatBot/components/FileCard.tsx`)?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  new Function('require', 'module', 'exports', '_l', code)(
    (name: string) => {
      if (name === 'react') return { ...React, memo: (value: unknown) => value };
      if (name === 'styled-components') return { div: () => 'div' };
      if (name === 'ming-ui') return { Icon: () => null };
      return require(name);
    },
    moduleLike,
    moduleLike.exports,
    (text: string) => text,
  );
  const FileCard = (
    moduleLike.exports as { default(props: object): React.ReactElement<{ onClick?: () => void; children: unknown }> }
  ).default;
  const displayed = FileCard({
    name: 'fixture.png',
    type: 'image/png',
    url: '/fixture.png',
    disableAttachmentActions: true,
  });
  assert.equal(displayed.props.onClick, undefined);
  assert.match(JSON.stringify(displayed.props.children), /fixture\.png/);
  assert.equal(typeof FileCard({ name: 'fixture.png' }).props.onClick, 'function');
});
