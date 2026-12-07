#!/usr/bin/env node
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const { createHash, randomBytes }: typeof import('node:crypto') = require('node:crypto');

type Gate = 'specs' | 'typecheck';
type Stamp = { key: string; writtenAt: number; strictRejections: boolean };
type Stamps = Partial<Record<Gate, Stamp>>;

const ROOT = path.resolve(__dirname, '..');
const TTL_MS = 6 * 60 * 60 * 1000;
const specExternalInput = /(?:_BEFORE(?:_|$)|_(?:SOURCE|NORMAL_ONLY|BASELINE_ONLY)$)/;
const specExternalInputs = [
  'GANTT_AB_REPORT', 'HAP755_TEST_REV', 'LABEL_NATIVE_CASES', 'PRINT_OBSERVATIONS',
  'QUICK_FILTER_REFERENCE', 'QUICK_FILTER_REPO', 'RULE_EVALUATION_DIRECTORY', 'RULE_OLD',
  'VECTOR_LABEL_EVIDENCE', 'WAVE18_BASE', 'WAVE19_BASE', 'WIDGET_FILTER_CASE', 'WIDGET_WIDTHS_FIXTURE_DIR',
];

function isGate(value: string | undefined): value is Gate {
  return value === 'specs' || value === 'typecheck';
}

function isStamp(value: unknown): value is Stamp {
  if (!value || typeof value !== 'object') return false;
  const stamp = value as Partial<Stamp>;
  return typeof stamp.key === 'string' && /^[a-f0-9]{64}$/.test(stamp.key) &&
    Number.isSafeInteger(stamp.writtenAt) && typeof stamp.strictRejections === 'boolean';
}

function specNodeOptions(raw: string | undefined) {
  const options = raw?.match(/(?:[^\s"]|"(?:\\.|[^"\\])*")+/g) ?? [];
  let strictRejections = false;
  const otherOptions = options.filter(option => {
    const match = /^"?--unhandled[-_]rejections=([^"]+)"?$/.exec(option);
    if (!match) return true;
    strictRejections = match[1] === 'strict';
    // Keep non-default rejection modes in the key. A plain strict flag and
    // no explicit setting share a key, with strength checked separately.
    return !strictRejections;
  });
  return { otherOptions, strictRejections };
}

function createGateCache(root = ROOT, env = process.env, now = Date.now) {
  const modules = path.join(root, 'node_modules');
  const filename = path.join(modules, '.cache/openweb-gate-stamp.json');

  function git(...args: string[]): string {
    return execFileSync('git', args, {
      cwd: root,
      env: { ...env, GIT_OPTIONAL_LOCKS: '0' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  }

  function currentKey(gate: Gate): string | null {
    if (env['NO_GATE_CACHE'] === '1' || env['GATE_CACHE'] === '0' || !fs.existsSync(modules)) return null;
    // The optional comparison ref can move independently of the checked tree.
    if (gate === 'typecheck' && (env['SKIP_TYPECHECK'] === '1' || env['STRICT_DEBT_BASE_REF'])) return null;
    // Explicit asset checks, comparison refs and external fixtures can change outside HEAD.
    if (gate === 'specs' && (
      env['SKIP_TESTS'] === '1' || env['WAVE20_VERIFY_BUNDLES'] === '1' ||
      specExternalInputs.some(name => env[name]) ||
      Object.keys(env).some(name => env[name] && specExternalInput.test(name))
    )) return null;

    try {
      const tree = git('rev-parse', 'HEAD^{tree}');
      if (!tree || git('status', '--porcelain', '--untracked-files=all')) return null;
      const stampFiles = ['.install-stamp', '.install-stamp.json']
        .map(file => path.join(modules, file))
        .filter(file => fs.existsSync(file));
      const dependencies = createHash('sha256');
      for (const file of stampFiles.length ? stampFiles : [path.join(root, 'bun.lock'), path.join(root, 'package.json')]) {
        dependencies.update(path.basename(file)).update('\0').update(fs.readFileSync(file)).update('\0');
      }
      const rawNodeOptions = env['NODE_OPTIONS'];
      const nodeOptions = gate === 'specs'
        ? specNodeOptions(rawNodeOptions).otherOptions
        : rawNodeOptions?.trim() === '--unhandled-rejections=strict' ? undefined : rawNodeOptions;
      return createHash('sha256').update(JSON.stringify([
        'v1', gate, tree, dependencies.digest('hex'), process.version,
        gate === 'specs' ? env['NODE_ENV'] : undefined, env['BABEL_ENV'], nodeOptions, env['NODE_PATH'], env['TZ'],
      ])).digest('hex');
    } catch {
      return null;
    }
  }

  function read(): Stamps {
    try {
      const stored: { version?: unknown; specs?: unknown; typecheck?: unknown } =
        JSON.parse(fs.readFileSync(filename, 'utf8'));
      if (stored?.version === 1) {
        return {
          ...(isStamp(stored.specs) ? { specs: stored.specs } : {}),
          ...(isStamp(stored.typecheck) ? { typecheck: stored.typecheck } : {}),
        };
      }
    } catch {
      // A missing, corrupt or unreadable stamp always runs the gate.
    }
    return {};
  }

  function valid(stamp: Stamp | undefined, key: string, time: number): stamp is Stamp {
    return !!stamp && stamp.key === key && stamp.writtenAt <= time && time - stamp.writtenAt < TTL_MS;
  }

  function check(gate: Gate): boolean {
    const key = currentKey(gate);
    if (!key) return false;
    const stamp = read()[gate];
    const strict = gate === 'specs' && specNodeOptions(env['NODE_OPTIONS']).strictRejections;
    return valid(stamp, key, now()) && (!strict || stamp.strictRejections);
  }

  function write(gate: Gate, expectedKey = currentKey(gate)): boolean {
    // A gate may run while a developer switches branches or edits files.
    if (!expectedKey || currentKey(gate) !== expectedKey) return false;
    const entries = read();
    const writtenAt = now();
    const strictRejections = gate === 'specs' && specNodeOptions(env['NODE_OPTIONS']).strictRejections;
    const existing = entries[gate];
    if (!strictRejections && valid(existing, expectedKey, writtenAt) && existing.strictRejections) return true;

    entries[gate] = { key: expectedKey, writtenAt, strictRejections };
    let temporary: string | undefined;
    try {
      fs.mkdirSync(path.dirname(filename), { recursive: true });
      temporary = `${filename}.${process.pid}.${randomBytes(8).toString('hex')}.tmp`;
      fs.writeFileSync(temporary, JSON.stringify({ version: 1, ...entries }) + '\n', { flag: 'wx' });
      fs.renameSync(temporary, filename);
      return true;
    } catch {
      if (temporary) {
        try {
          fs.unlinkSync(temporary);
        } catch {
          // The original gate result remains valid even if caching fails.
        }
      }
      return false;
    }
  }

  return { currentKey, check, write };
}

function reportGateCacheHit(gate: Gate): void {
  console.log(`gate-cache: ${gate} 命中，复用 6 小时内同一干净树的通过结果。`);
}

const gateCache = { createGateCache, reportGateCacheHit };
export type { Gate };
export type GateCache = typeof gateCache;
module.exports = gateCache;

if (require.main === module) {
  const [, , command, gate, expectedKey] = process.argv;
  if (!isGate(gate) || !['check', 'key', 'write'].includes(command)) {
    console.error('用法: node scripts/gate-cache.ts <check|write|key> <specs|typecheck>');
    process.exitCode = 64;
  } else {
    const cache = createGateCache();
    if (command === 'check') {
      if (cache.check(gate)) reportGateCacheHit(gate);
      else process.exitCode = 1;
    } else if (command === 'write') {
      cache.write(gate, expectedKey);
    } else {
      // pre-push carries this key from before the gate to its successful write.
      const key = cache.currentKey(gate);
      if (key) console.log(key);
    }
  }
}
