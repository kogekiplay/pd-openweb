const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  parseJsFilenameMaps,
  parseCssFilenameMap,
  parseCssChunkMap,
  verifyRuntime,
} = require('./verifyWebpackAssets.ts');

// These two shapes are emitted by the main and extracted single-page builds.
const named = 'r.u=e=>e===3?"shared.entry.js":({1:"calendar"}[e]||e)+"."+{1:"abc",2:"def"}[e]+".chunk.js";';
const numeric = 'r.u=e=>e+"."+{1:"abc",2:"def"}[e]+".chunk.js";';
assert.deepEqual(
  [...parseJsFilenameMaps(named)[0]],
  [
    ['3', 'shared.entry.js'],
    ['1', 'calendar.abc.chunk.js'],
    ['2', '2.def.chunk.js'],
  ],
);
assert.deepEqual(
  [...parseJsFilenameMaps(numeric)[0]],
  [
    ['1', '1.abc.chunk.js'],
    ['2', '2.def.chunk.js'],
  ],
);

const mixed =
  'r.u=e=>9e3===e?e+".abc.chunk.js":e===2?"shared-markdown.def.chunk.js":' +
  '{4:"common"}[e]+"."+{4:"ghi"}[e]+".entry.js",r.miniCssF=e=>"style.css";';
assert.deepEqual(
  [...parseJsFilenameMaps(mixed)[0]],
  [
    ['9000', '9000.abc.chunk.js'],
    ['2', 'shared-markdown.def.chunk.js'],
    ['4', 'common.ghi.entry.js'],
  ],
);

const block =
  'r.u=$=>{if(9e3===$)return $+".abc.chunk.js";if($===2)return"shared.entry.js"},r.miniCssF=e=>"style.css";';
assert.deepEqual(
  [...parseJsFilenameMaps(block)[0]],
  [
    ['9000', '9000.abc.chunk.js'],
    ['2', 'shared.entry.js'],
  ],
);

const conditionalName = 'r.u=c=>(494===c?"embed-lang-config":c)+"."+{215:"hash1",494:"hash2"}[c]+".entry.js";';
assert.deepEqual(
  [...parseJsFilenameMaps(conditionalName)[0]],
  [['215', '215.hash1.entry.js'], ['494', 'embed-lang-config.hash2.entry.js']],
);

const fallback = 'r.u=e=>1===e?e+".abc.chunk.js":"embed-lang-config.def.entry.js";';
assert.deepEqual(
  [...parseJsFilenameMaps(fallback)[0]],
  [
    ['1', '1.abc.chunk.js'],
    ['default', 'embed-lang-config.def.entry.js'],
  ],
);

for (const code of ['r.miniCssF=e=>({1:"style"})[e]+".css";', 'r.miniCssF=e=>""+{1:"style"}[e]+".css";']) {
  assert.deepEqual([...parseCssFilenameMap(code)[0]], [['1', 'style.css']]);
}

// Production minification emits 9000 as 9e3. Compare against JavaScript's
// actual filename resolution, and retain the missing-file check for this ID.
const exponential = 'r.u=e=>e+"."+{3:"small",9e3:"7eb52d42"}[e]+".chunk.js";';
const loader = new Function('r', exponential + 'return r.u;')({});
assert.deepEqual(
  [...parseJsFilenameMaps(exponential)[0]],
  [
    ['3', loader(3)],
    ['9000', loader(9000)],
  ],
);
assert.deepEqual([...parseCssFilenameMap('r.miniCssF=e=>({9e3:"large"})[e]+".css";')[0]], [['9000', 'large.css']]);
assert.deepEqual([...parseCssChunkMap('r.f.miniCss=(e,t)=>{var a={9e3:1};};')[0]], ['9000']);
const inlinedCss = 'r.f.miniCss=(c,b)=>{e[c]?b.push(e[c]):0!==e[c]&&{1:1,9e3:1}[c]&&b.push(load(c));};';
assert.deepEqual([...parseCssChunkMap(inlinedCss)[0]], ['1', '9000']);
const cssWithId = 'r.miniCssF=c=>c+"."+{1:"small",9e3:"large"}[c]+".css";';
assert.deepEqual(
  [...parseCssFilenameMap(cssWithId)[0]],
  [['1', '1.small.css'], ['9000', '9000.large.css']],
);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hap-webpack-assets-spec-'));

try {
  const runtime = path.join(dir, 'runtime.entry.js');
  fs.writeFileSync(runtime, numeric + 'r.miniCssF=e=>({1:"style"})[e]+".css";r.f.miniCss=(e,t)=>{var a={1:1};};');
  for (const file of ['1.abc.chunk.js', '2.def.chunk.js', 'style.css']) fs.writeFileSync(path.join(dir, file), '');
  assert.equal(verifyRuntime(runtime).missingMappings.length, 0);
  assert.equal(verifyRuntime(runtime).missingJsFiles.length, 0);
  assert.equal(verifyRuntime(runtime).missingCssFiles.length, 0);
  fs.unlinkSync(path.join(dir, '2.def.chunk.js'));
  fs.unlinkSync(path.join(dir, 'style.css'));
  assert.match(verifyRuntime(runtime).missingJsFiles[0], /2\.def\.chunk\.js/);
  assert.match(verifyRuntime(runtime).missingCssFiles[0], /style\.css/);
  fs.writeFileSync(runtime, 'r.u=e=>unknownMap[e];');
  assert.match(verifyRuntime(runtime).missingMappings[0], /could not parse/);
  fs.writeFileSync(runtime, 'r.miniCssF=e=>({1:"style"})[e]+".css";' + inlinedCss);
  const inlinedResult = verifyRuntime(runtime);
  assert.equal(inlinedResult.cssChunkCount, 2);
  assert.match(inlinedResult.missingCssFiles[0], /style\.css/);
  assert.match(inlinedResult.missingMappings[0], /chunk 9000 is marked as css chunk/);
  fs.writeFileSync(runtime, cssWithId + inlinedCss);
  for (const file of ['1.small.css', '9000.large.css']) fs.writeFileSync(path.join(dir, file), '');
  assert.equal(verifyRuntime(runtime).missingMappings.length, 0);
  assert.equal(verifyRuntime(runtime).missingCssFiles.length, 0);
  fs.unlinkSync(path.join(dir, '9000.large.css'));
  assert.match(verifyRuntime(runtime).missingCssFiles[0], /chunk 9000 -> 9000\.large\.css/);
  fs.writeFileSync(runtime, 'r.miniCssF=e=>({1:"style"})[e]+".css";r.f.miniCss=(c,b)=>{load(c,b);};');
  assert.match(verifyRuntime(runtime).missingMappings[0], /could not parse chunk markers/);
  fs.writeFileSync(runtime, exponential);
  for (const id of [3, 9000]) fs.writeFileSync(path.join(dir, loader(id)), '');
  assert.equal(verifyRuntime(runtime).missingJsFiles.length, 0);
  fs.unlinkSync(path.join(dir, loader(9000)));
  assert.match(verifyRuntime(runtime).missingJsFiles[0], /chunk 9000 -> 9000\.7eb52d42\.chunk\.js/);
  fs.writeFileSync(runtime, fallback);
  assert.match(verifyRuntime(runtime).missingJsFiles[0], /embed-lang-config\.def\.entry\.js/);
  fs.writeFileSync(path.join(dir, 'embed-lang-config.def.entry.js'), '');
  assert.equal(verifyRuntime(runtime).missingJsFiles.length, 0);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('Runtime asset validation detects missing JS/CSS and unsupported loader maps.');
