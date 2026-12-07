const fs = require('fs');
const path = require('path');

const PACK_DIRS = ['build/dist/pack', 'build/dist/single/pack', 'build/dist/singleExtractModules/pack'];
const STATIC_TABLE = String.raw`(?:\{[^{}]*\}|\[[^\[\]]*\])`;

function parseObjectEntries(objectCode) {
  const entries = new Map();
  const entryReg = /(?:^|,)\s*(\d+(?:e\+?\d+)?)\s*:\s*["']([^"']+)["']/gi;
  let entryMatch;

  while ((entryMatch = entryReg.exec(objectCode))) {
    entries.set(String(Number(entryMatch[1])), entryMatch[2]);
  }

  return entries;
}

function parseFilenameTable(tableCode: string) {
  if (tableCode.startsWith('[')) {
    const entries = new Map<string, string>();
    tableCode.slice(1, -1).split(',').forEach((item, index) => {
      const value = /^\s*(?:"([\w.-]+)"|'([\w.-]+)')\s*$/.exec(item);
      if (value) entries.set(String(index), value[1] ?? value[2]);
    });
    return entries;
  }
  return parseObjectEntries(tableCode.slice(1, -1));
}

function parseJsFilenameMaps(runtimeCode) {
  const maps = [];
  // Minifiers can emit either a conditional expression or a block of early returns.
  const reg =
    /\.u\s*=\s*([a-zA-Z_$][\w$]*)\s*=>\s*(\{(?:[^{}]|\{[^{}]*\})*\}|[\s\S]*?)(?=,\s*[a-zA-Z_$][\w$]*\.[a-zA-Z_$][\w$]*\s*=|,\s*\(\(\)\s*=>|;|$)/g;
  let match;

  while ((match = reg.exec(runtimeCode))) {
    const entries = new Map();
    const variableName = match[1].replace(/\$/g, '\\$');
    const expression = match[2];
    const id = '([0-9]+(?:[eE]\\+?[0-9]+)?)';
    const conditionReg = new RegExp(
      `(?:${variableName}\\s*===\\s*${id}|${id}\\s*===\\s*${variableName})\\s*(?:\\?|\\)\\s*return\\s*)\\s*` +
        `(?:(${variableName})\\s*\\+\\s*)?["']([^"']+\\.js)["']`,
      'g',
    );
    let conditionMatch;

    while ((conditionMatch = conditionReg.exec(expression))) {
      const chunkId = String(Number(conditionMatch[1] ?? conditionMatch[2]));
      entries.set(chunkId, conditionMatch[3] ? `${chunkId}${conditionMatch[4]}` : conditionMatch[4]);
    }

    const table = (name: string) => `(?<${name}>${STATIC_TABLE})\\[${variableName}\\]`;
    const numericId = '[0-9]+(?:[eE]\\+?[0-9]+)?';
    const conditionalName =
      `\\((?:${variableName}\\s*===\\s*(?<rightId>${numericId})|(?<leftId>${numericId})\\s*===\\s*${variableName})` +
      `\\s*\\?\\s*["'](?<name>[^"']+)["']\\s*:\\s*${variableName}\\)`;
    const hashMapMatch = expression.match(
      new RegExp(
        `(?:\\(${table('fallbackNames')}\\s*\\|\\|\\s*${variableName}\\)|${table('names')}|${conditionalName}|${variableName})` +
          `\\s*\\+\\s*["']\\.["']\\s*\\+\\s*${table('hashes')}\\s*\\+\\s*["']\\.(?<kind>chunk|entry)\\.js["']`,
      ),
    )?.groups;

    if (hashMapMatch) {
      const { fallbackNames, names, name, leftId, rightId, hashes, kind } = hashMapMatch;
      const nameMap = parseFilenameTable(fallbackNames ?? names ?? '');
      if (name) nameMap.set(String(Number(leftId ?? rightId)), name);
      const hashMap = parseFilenameTable(hashes);

      hashMap.forEach((chunkHash, chunkId) => {
        entries.set(chunkId, `${nameMap.get(chunkId) || chunkId}.${chunkHash}.${kind}.js`);
      });
    }

    // Webpack can emit a lone remaining filename as the final branch, with no explicit ID.
    const fallback = expression.match(/(?:^|:)\s*["']([^"']+\.js)["']\s*$/);
    if (fallback) entries.set('default', fallback[1]);

    maps.push(entries);
  }

  return maps;
}

function parseCssFilenameMap(runtimeCode) {
  const maps = [];
  const reg = new RegExp(String.raw`\.miniCssF\s*=\s*([a-zA-Z_$][\w$]*)\s*=>\s*(?:(\1\s*\+\s*["']\.["']\s*\+\s*)|["']{2}\s*\+\s*)?\(?\s*(${STATIC_TABLE})\)?\[\1\]\s*\+\s*["']\.css["']`, 'g');
  let match;

  while ((match = reg.exec(runtimeCode))) {
    const includesId = Boolean(match[2]);
    const entries = parseFilenameTable(match[3]);
    entries.forEach((hash, id) => entries.set(id, includesId ? `${id}.${hash}.css` : `${hash}.css`));
    maps.push(entries);
  }

  return maps;
}

function parseCssChunkMap(runtimeCode) {
  // Terser can inline esbuild's marker map into the short-circuit loader guard.
  const variableMap = new RegExp(String.raw`\.f\.miniCss\s*=\s*\([^)]*\)\s*=>\s*\{\s*var\s+[a-zA-Z_$][\w$]*\s*=\s*(${STATIC_TABLE})`, 'g');
  const inlinedMap = new RegExp(String.raw`\.f\.miniCss\s*=\s*\(\s*([a-zA-Z_$][\w$]*)\s*,[^)]*\)\s*=>\s*\{[^{};]*&&\s*(${STATIC_TABLE})\s*\[\s*\1\s*\]\s*&&`, 'g');
  const maps = [
    ...Array.from(runtimeCode.matchAll(variableMap), match => match[1]),
    ...Array.from(runtimeCode.matchAll(inlinedMap), match => match[2]),
  ];
  return maps.map(table => {
    const contents = table.slice(1, -1);
    if (table.startsWith('[')) {
      return new Set(contents.split(',').flatMap((marker, index) => marker.trim() === '1' ? [String(index)] : []));
    }
    return new Set(Array.from(
      contents.matchAll(/(?:^|,)\s*(\d+(?:e\+?\d+)?)\s*:\s*1\s*(?=,|$)/gi),
      match => String(Number(match[1])),
    ));
  });
}

function mergeFilenameMaps(maps, runtimePath, assetType, duplicateMappings) {
  const merged = new Map();

  maps.forEach(map => {
    map.forEach((assetFile, chunkId) => {
      const existing = merged.get(chunkId);

      if (existing && existing !== assetFile) {
        duplicateMappings.push(`${runtimePath}: ${assetType} chunk ${chunkId} -> ${existing}, ${assetFile}`);
      }

      merged.set(chunkId, assetFile);
    });
  });

  return merged;
}

function mergeChunkMaps(maps) {
  const merged = new Set();

  maps.forEach(map => {
    map.forEach(chunkId => merged.add(chunkId));
  });

  return merged;
}

function verifyRuntime(runtimePath) {
  const runtimeCode = fs.readFileSync(runtimePath, 'utf8');
  const packDir = path.dirname(runtimePath);
  const jsFilenameMaps = parseJsFilenameMaps(runtimeCode);
  const cssFilenameMaps = parseCssFilenameMap(runtimeCode);
  const cssChunkMaps = parseCssChunkMap(runtimeCode);
  const duplicateMappings = [];
  const missingJsFiles = [];
  const missingMappings = [];
  const missingCssFiles = [];
  const jsFilenameMap = mergeFilenameMaps(jsFilenameMaps, runtimePath, 'js', duplicateMappings);
  const cssFilenameMap = mergeFilenameMaps(cssFilenameMaps, runtimePath, 'css', duplicateMappings);
  const cssChunkMap = mergeChunkMaps(cssChunkMaps);

  if (/\.u\s*=\s*[a-zA-Z_$][\w$]*\s*=>/.test(runtimeCode) && !jsFilenameMap.size) {
    missingMappings.push(`${runtimePath}: found JS runtime loader but could not parse filename mappings`);
  }

  jsFilenameMap.forEach((jsFile, chunkId) => {
    const jsPath = path.join(packDir, jsFile);

    if (!fs.existsSync(jsPath)) {
      missingJsFiles.push(`${runtimePath}: chunk ${chunkId} -> ${jsFile}`);
    }
  });

  if (/\.f\.miniCss\s*=/.test(runtimeCode) && !cssChunkMap.size) {
    missingMappings.push(`${runtimePath}: found CSS runtime loader but could not parse chunk markers`);
  }

  if ((cssChunkMap.size || /\.miniCssF\s*=/.test(runtimeCode)) && !cssFilenameMap.size) {
    missingMappings.push(`${runtimePath}: found css chunk markers but no miniCssF filename map`);
  }

  cssFilenameMap.forEach((cssFile, chunkId) => {
    const cssPath = path.join(packDir, cssFile);

    if (!fs.existsSync(cssPath)) {
      missingCssFiles.push(`${runtimePath}: chunk ${chunkId} -> ${cssFile}`);
    }
  });

  cssChunkMap.forEach(chunkId => {
    if (!cssFilenameMap.has(chunkId)) {
      missingMappings.push(`${runtimePath}: chunk ${chunkId} is marked as css chunk but has no miniCssF mapping`);
    }
  });

  return {
    jsChunkCount: jsFilenameMap.size,
    cssChunkCount: cssChunkMap.size,
    duplicateMappings,
    missingJsFiles,
    missingMappings,
    missingCssFiles,
  };
}

function getRuntimeFiles(packDir) {
  if (!fs.existsSync(packDir)) return [];

  return fs
    .readdirSync(packDir)
    .filter(file => file.endsWith('.entry.js'))
    .filter(file =>
      /\.u\s*=\s*[a-zA-Z_$][\w$]*\s*=>|\.miniCssF\s*=/.test(fs.readFileSync(path.join(packDir, file), 'utf8')),
    )
    .map(file => path.join(packDir, file));
}

function main() {
  const rootPath = process.cwd();
  const packDirs = PACK_DIRS.map(dir => path.resolve(rootPath, dir));
  const missingPackDirs = packDirs.filter(packDir => !fs.existsSync(packDir));
  const runtimeFiles = packDirs.flatMap(getRuntimeFiles);
  const errors = [];
  let jsChunkCount = 0;
  let cssChunkCount = 0;

  missingPackDirs.forEach(packDir => {
    errors.push(`Missing webpack pack directory: ${packDir}`);
  });

  if (!runtimeFiles.length) {
    errors.push('No webpack runtime entry files found');
  }

  runtimeFiles.forEach(runtimePath => {
    const result = verifyRuntime(runtimePath);

    jsChunkCount += result.jsChunkCount;
    cssChunkCount += result.cssChunkCount;
    errors.push(
      ...result.duplicateMappings,
      ...result.missingJsFiles,
      ...result.missingMappings,
      ...result.missingCssFiles,
    );
  });

  if (errors.length) {
    console.error('Webpack runtime assets verification failed:');
    errors.forEach(error => console.error(`- ${error}`));
    process.exit(1);
  }

  console.log(
    `Webpack runtime assets verified: ${jsChunkCount} js chunks, ${cssChunkCount} css chunks in ${runtimeFiles.length} runtime files`,
  );
}

if (require.main === module) main();
module.exports = { parseJsFilenameMaps, parseCssFilenameMap, parseCssChunkMap, verifyRuntime };
