const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface SaveGuardExports {
  runWithSavingLock: (
    savingRef: { current: boolean },
    setSaving: (saving: boolean) => void,
    task: () => Promise<void>,
  ) => Promise<boolean>;
  persistSignatureUrl: (args: {
    signUrl: string;
    isPublic: boolean;
    hasAccount: boolean;
    editSign: (args: { url: string }) => Promise<unknown>;
    onChange: (url: string) => void;
    onSuccess: () => void;
  }) => Promise<boolean>;
}

function loadSaveGuard(): SaveGuardExports {
  const compiled = transformFileSync(path.join(__dirname, 'saveGuard.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<SaveGuardExports> } = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as SaveGuardExports;
}

const guard = loadSaveGuard();

test('runWithSavingLock blocks concurrent saves and resets state in finally on error', async () => {
  const savingRef = { current: false };
  const savingStates: boolean[] = [];
  let releaseFirst!: () => void;
  let calls = 0;

  const first = guard.runWithSavingLock(
    savingRef,
    v => savingStates.push(v),
    async () => {
      calls += 1;
      await new Promise<void>(resolve => {
        releaseFirst = resolve;
      });
    },
  );

  const second = await guard.runWithSavingLock(
    savingRef,
    v => savingStates.push(v),
    async () => {
      calls += 1;
    },
  );

  assert.equal(second, false, 'concurrent invocation must be ignored while saving');
  assert.equal(calls, 1);
  assert.deepEqual(savingStates, [true]);

  releaseFirst();
  assert.equal(await first, true);
  assert.equal(savingRef.current, false);
  assert.deepEqual(savingStates, [true, false]);

  await assert.rejects(
    guard.runWithSavingLock(
      savingRef,
      v => savingStates.push(v),
      async () => {
        throw new Error('upload failed');
      },
    ),
    /upload failed/,
  );
  assert.equal(savingRef.current, false, 'savingRef must reset after rejection');
  assert.equal(savingStates[savingStates.length - 1], false);
});

test('persistSignatureUrl awaits editSign and leaves popup open on rejection or falsy result', async () => {
  const changes: string[] = [];
  let closed = 0;

  await assert.rejects(
    guard.persistSignatureUrl({
      signUrl: 'https://cdn.example.com/sign.png',
      isPublic: false,
      hasAccount: true,
      editSign: async () => {
        throw new Error('network error');
      },
      onChange: url => changes.push(url),
      onSuccess: () => {
        closed += 1;
      },
    }),
    /network error/,
  );
  assert.deepEqual(changes, []);
  assert.equal(closed, 0);

  const falsyOk = await guard.persistSignatureUrl({
    signUrl: 'https://cdn.example.com/sign.png',
    isPublic: false,
    hasAccount: true,
    editSign: async () => false,
    onChange: url => changes.push(url),
    onSuccess: () => {
      closed += 1;
    },
  });
  assert.equal(falsyOk, false);
  assert.deepEqual(changes, []);
  assert.equal(closed, 0);

  const ok = await guard.persistSignatureUrl({
    signUrl: 'https://cdn.example.com/sign.png',
    isPublic: false,
    hasAccount: true,
    editSign: async () => true,
    onChange: url => changes.push(url),
    onSuccess: () => {
      closed += 1;
    },
  });
  assert.equal(ok, true);
  assert.deepEqual(changes, ['https://cdn.example.com/sign.png']);
  assert.equal(closed, 1);
});
