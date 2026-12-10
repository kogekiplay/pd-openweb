const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const webpack: typeof import('webpack') = require('webpack');

process.env['NODE_ENV'] = 'production';
const make: (kind: string) => import('webpack').Configuration = require('./webpack.config.ts');

async function verify(kind: string) {
  const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'shared-factories-')));
  const config = make(kind);
  const plugin = config.plugins?.find(candidate => candidate?.constructor.name === 'ShareFactoryChunks');
  const recheck = config.plugins?.find(candidate =>
    candidate && candidate.constructor === Object && String(candidate.apply).includes('RecheckAvailableModulesAfterSplitChunks'),
  );
  assert.ok(plugin && recheck);
  assert.equal(config.optimization?.removeAvailableModules, true);
  const checkEmbed = kind === 'singleExtractModules';
  const embedEntry = 'viewembed-deadbeef';
  const searchEditor = `() => import(/* webpackChunkName: 'worksheet-search-editor' */ './searchEditor')`;
  const interactions = `
    globalThis.dialog = () => import(/* webpackChunkName: 'conditional-dialog' */ './dialog');
    globalThis.tooltip = () => import(/* webpackChunkName: 'form-tooltip' */ './tooltip');
    globalThis.desktop = () => import(/* webpackChunkName: 'viewembed-desktop-view' */ './business');
    globalThis.mobile = () => import(/* webpackChunkName: 'mobile-runtime' */ './mobile');
  `;
  const files = {
    'entry.js': `globalThis.open = [
      () => import(/* webpackChunkName: 'list' */ './list'),
      () => import(/* webpackChunkName: 'record' */ './record'),
      () => import(/* webpackChunkName: 'other' */ './other'),
    ];
    globalThis.parentModule = require('./parentModule');
    ${checkEmbed ? `globalThis.searchFromOtherEntry = ${searchEditor};` : ''}`,
    'parentModule.js': 'module.exports = 4;',
    'list.js': `module.exports = [require('./common'), require('./listOnly'), require('./sound.bin'), require('./parentModule')];`,
    'record.js': `module.exports = [require('./common'), require('./recordOnly'), require('./sound.bin'), require('./parentModule')];`,
    'other.js': `module.exports = require('./recordOnly');`,
    'sound.bin': 'asset bytes',
    'common.js': 'module.exports = 1;',
    'listOnly.js': 'module.exports = 2;',
    'recordOnly.js': 'module.exports = 3;',
    ...(checkEmbed ? {
      // The editor is reachable from both entries, but only the embed has the worksheet factory at startup.
      'embed.js': `globalThis.worksheet = require('./worksheet'); globalThis.searchFromEmbed = ${searchEditor}; ${interactions}`,
      'business.js': "module.exports = [require('./dialogFactory'), require('./tooltipFactory'), require('./businessFactory')];",
      'mobile.js': "module.exports = require('./businessFactory');",
      'dialog.js': "module.exports = [require('./dialogFactory'), require('./businessFactory')];",
      'tooltip.js': "module.exports = require('./tooltipFactory');",
      'dialogFactory.js': 'module.exports = 259;',
      'tooltipFactory.js': 'module.exports = 260;',
      'businessFactory.js': 'module.exports = 261;',
      'searchEditor.js': "module.exports = require('./worksheet');",
      'worksheet.js': 'module.exports = 258;',
    } : {}),
  };
  for (const [file, content] of Object.entries(files)) fs.writeFileSync(path.join(directory, file), content);
  const compiler = webpack({
    context: directory,
    mode: 'production',
    entry: checkEmbed ? { main: './entry.js', [embedEntry]: './embed.js' } : './entry.js',
    output: { path: path.join(directory, 'dist') },
    module: { rules: [{ test: /\.bin$/, type: 'asset/resource' }] },
    optimization: {
      removeAvailableModules: config.optimization?.removeAvailableModules,
      splitChunks: {
        cacheGroups: {
          parent: { test: /parentModule/, name: 'parent-available', chunks: 'initial', enforce: true },
        },
      },
      concatenateModules: false,
      minimize: false,
    },
    plugins: [recheck, plugin],
  });
  assert.ok(compiler);
  try {
    const stats = await new Promise<import('webpack').Stats>((resolve, reject) => {
      compiler.run((error, result) => error || !result ? reject(error ?? new Error('missing stats')) : resolve(result));
    });
    assert.equal(stats.hasErrors(), false, stats.toString({ all: false, errors: true }));
    const { chunkGraph, namedChunkGroups, chunks } = stats.compilation;
    const consumers = (file: string) => {
      const matches = [...chunks].filter(chunk => [...chunkGraph.getChunkModulesIterable(chunk)].some(
        module => module.nameForCondition() === path.join(directory, file),
      ));
      assert.equal(matches.length, 1, file);
      return [...namedChunkGroups].filter(([, group]) => group.chunks.includes(matches[0]!)).map(([name]) => name).sort();
    };
    assert.deepEqual(consumers('parentModule.js'), ['main']);
    assert.deepEqual(consumers('common.js'), ['list', 'record']);
    assert.deepEqual(consumers('recordOnly.js'), ['other', 'record']);
    assert.deepEqual(consumers('listOnly.js'), ['list']);
    assert.deepEqual(consumers('sound.bin'), ['list', 'record']);
    if (checkEmbed) {
      assert.deepEqual(consumers('worksheet.js'), [embedEntry, 'worksheet-search-editor']);
      // Both factories share the business chunk. Their different interaction consumers must
      // all receive the reused chunk, but mobile must stay in a separate cold-consumer key.
      for (const factory of ['dialogFactory.js', 'tooltipFactory.js']) {
        assert.deepEqual(consumers(factory), ['conditional-dialog', 'form-tooltip', 'viewembed-desktop-view']);
      }
      assert.deepEqual(consumers('businessFactory.js'), ['conditional-dialog', 'mobile-runtime', 'viewembed-desktop-view']);
    }
    assert.equal(stats.compilation.getAssets().filter(asset => asset.name.endsWith('.bin')).length, 1);
  } finally {
    await new Promise<void>((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
    fs.rmSync(directory, { recursive: true, force: true });
  }
}
void Promise.all(['', 'single', 'singleExtractModules'].map(verify));
