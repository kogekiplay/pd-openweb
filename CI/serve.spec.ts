/**
 * dev server 代理配置的成对性护栏。
 *
 * 【这条 spec 在防什么】
 * rewriteAbsoluteHosts 把接口响应里的绝对地址（https://host:8880/excelapi）
 * 改写成相对地址（/excelapi），让请求落回 dev server；proxyConfigs 再把它转发到
 * 真实部署。两者必须【成对】存在 —— 只加改写、不加转发，比两者都不加【更糟】：
 *
 *   都不加 → 请求发绝对地址 → 浏览器报 CORS，错误信息直指问题。
 *   只改写 → 请求发到 localhost，没有匹配的代理，被 serve-handler 兜底成 SPA 的
 *            index.html，返回【200 + text/html】。调用方拿到一段 HTML 当接口响应去
 *            解析，报出来的是「解析失败」或「404 页面不存在」，完全看不出是代理漏了。
 *
 * 实际踩过：Config.WorksheetDownUrl（工作表导出/打印服务）两条都没加，
 * dev 下点「导出 Excel」直接 CORS 失败。它不像 workflow / report 那样在
 * __api_server__ 里有 dev 侧条目（见 CI/generate.js 的 apiMap），
 * 地址【纯粹来自接口响应】，所以两份清单都漏了它。
 *
 * 不 require CI/serve.js：那个模块一加载就会启动服务器。这里只做静态解析。
 */
const assert: typeof import('node:assert') = require('assert');
const fs: typeof import('node:fs') = require('fs');
const path: typeof import('node:path') = require('path');

const raw = fs.readFileSync(path.join(__dirname, 'serve.ts'), 'utf8');

// 先剥注释再解析。两个理由：
//   1. 注释里写满了 '/api/xxx' 这样的路径举例，不剥会被当成配置项读进来。
//   2. 括号配对要在纯代码上做。
// 剥的时候必须跟踪字符串状态 —— 源码里有 'https://…' 这类字面量，
// 见到 // 就当注释会把它从中间截断。
function stripComments(src: string): string {
  let out = '';
  let quote = null; // 当前所在字符串的引号字符
  let i = 0;

  while (i < src.length) {
    const c = src[i];
    const next = src[i + 1];

    if (quote) {
      if (c === '\\') {
        out += c + (next ?? '');
        i += 2;
        continue;
      }
      if (c === quote) quote = null;
      out += c;
      i++;
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      out += c;
      i++;
      continue;
    }

    if (c === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }

    if (c === '/' && next === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    out += c;
    i++;
  }

  return out;
}

const source = stripComments(raw);

// 单行数组（REWRITE_PREFIXES）和多行数组（proxyConfigs）都要能切，
// 所以按括号配对找结尾，不能靠 '\n];' 这种形状假设。
function sliceArray(varName: string): string {
  // 【别用 `const X = [` 这种定长前缀匹配】源文件从 .js 改成 .ts 之后，声明可能带
  // 类型标注（`const proxyConfigs: {...}[] = [`），定长前缀当场失配，
  // 而失败信息只会说「找不到 proxyConfigs」，看着像变量被删了。
  // 用正则，让声明名和 `=` 之间可以夹任意标注。
  const m = new RegExp(`const\\s+${varName}\\s*(?::[^=]+)?=\\s*\\[`).exec(source);
  if (!m) throw new Error(`serve.ts 里找不到 ${varName} —— 改名了就同步改这条 spec`);
  // 【从正则匹配的末尾取 `[`，不要 indexOf】类型标注里自己就带方括号
  //（`const proxyConfigs: {...}[] = [`），indexOf('[') 会切到类型里那个，
  // 括号配对随即错位，报出来的却是「没解析到 path」，跟真实原因毫无关系。
  const open = m.index + m[0].length - 1;
  let depth = 0;

  for (let i = open; i < source.length; i++) {
    if (source[i] === '[') depth++;
    else if (source[i] === ']' && --depth === 0) return source.slice(open + 1, i);
  }

  assert.fail(`${varName} 的数组字面量没有正常收尾`);
}

// 两套改写前缀都是简单的字符串数组字面量。
// 注意 sliceArray 用 `const <名字> = [` 定位，'const REWRITE_PREFIXES = [' 不会
// 误命中 'const PLATFORM_REWRITE_PREFIXES = ['（中间隔着 PLATFORM_），两者互不干扰。
function capture(match: RegExpMatchArray, index: number): string {
  const value = match[index];
  if (!value) throw new Error(`serve.ts 解析缺少第 ${index} 个捕获组`);
  return value;
}
const parseList = (name: string): string[] =>
  [...sliceArray(name).matchAll(/'([^']+)'/g)].map(match => capture(match, 1));
const rewritePrefixes = parseList('REWRITE_PREFIXES');
const platformPrefixes = parseList('PLATFORM_REWRITE_PREFIXES');

// proxyConfigs：取每个条目的 path（dev 侧匹配前缀）
const proxyBody = sliceArray('proxyConfigs');
const proxyPaths = [...proxyBody.matchAll(/\bpath:\s*'([^']+)'/g)].map(match => capture(match, 1));

assert.ok(rewritePrefixes.length > 0, '没解析到 REWRITE_PREFIXES，解析逻辑失效了');
assert.ok(platformPrefixes.length > 0, '没解析到 PLATFORM_REWRITE_PREFIXES，解析逻辑失效了');
assert.ok(proxyPaths.length > 0, '没解析到 proxyConfigs 的 path，解析逻辑失效了');

// 【匹配规则要和 serve.js 的实际判定一致】
// 转发的判定是 req.url.startsWith(config.path)。改写后的地址形如
// `<prefix>/Xxx`（调用点自己拼下一段），所以只要有【某条 path 是它的前缀】就成立：
//   '/file/'      ↔ path '/file/'
//   '/chatmq'     ↔ path '/chatmq/'
//   '/excelapi'   ↔ path '/excelapi/'
//   '/file/mdpub' ↔ path '/file/'    ← 按仓拆分后的子前缀，由 '/file/' 一条覆盖
// 【原先写的是精确相等】那会把上面最后一类误判成「没有转发条目」。
// 改写前缀按仓拆开是必须的：整个 '/file/' 一起改写会把 documentHost 也改成
// 相对地址，而那个值前端是要【回传给后端】的（见 REWRITE_PREFIXES 处的说明），
// 于是 dev 下所有文件上传都建不了节点。
for (const [listName, prefixes] of [
  ['REWRITE_PREFIXES', rewritePrefixes],
  ['PLATFORM_REWRITE_PREFIXES', platformPrefixes],
 ] as Array<[string, string[]]>) {
  for (const prefix of prefixes) {
    // '/' 是唯一豁免：它就是 dev server 自己的根（主站 SPA），本地直接就有，
    // 不需要也不该有转发条目。见 PLATFORM_REWRITE_PREFIXES 的注释。
    if (prefix === '/') continue;

    // 与运行时同口径：改写后的请求是 `<prefix>/Xxx`，只要有一条 path 是它的前缀就会被转发
    const sample = prefix.endsWith('/') ? prefix : `${prefix}/`;
    const covered = proxyPaths.some(p => sample.startsWith(p));
    assert.ok(
      covered,
      `${listName} 里的 '${prefix}' 在 proxyConfigs 里没有对应的转发条目。\n` +
        `  后果是【静默】的：请求被 serve-handler 兜底成 SPA 的 index.html（200 + HTML），\n` +
        `  调用方报「解析失败」，看着完全不像代理问题。\n` +
        `  现有 proxyConfigs 的 path：${proxyPaths.join(', ')}`,
    );
  }
}

// 平台管理（/pm）必须四件套齐全，少一件页面就停在「初始化失败，请刷新页面后重试」，
// 而且三种成因的【症状完全一样】，靠看页面区分不了：
//   1. /pm 没在 REWRITE_PREFIXES  → 压根不跳 localhost，还在生产（不算坏，但不是本意）
//   2. /platformapi 没有转发条目   → GetSysSettings 拿到 dev 自己的 index.html 当 JSON 解析
//   3. /platformapi 没开 rewriteHosts → 控制台照着响应里的绝对 accountApiUrl 发 XHR，被 CORS 挡死
assert.ok(rewritePrefixes.includes('/pm/'), "REWRITE_PREFIXES 里缺 '/pm/'，dev 下点平台管理会跳到生产地址");
assert.ok(proxyPaths.includes('/platformapi/'), "proxyConfigs 里缺 path '/platformapi/'");
assert.ok(
  /name: 'platformapi'[\s\S]{0,220}?rewriteHosts: PLATFORM_REWRITE_PREFIXES/.test(source),
  'platformapi 这条代理必须带 rewriteHosts: PLATFORM_REWRITE_PREFIXES，否则平台管理会对着生产发 XHR 被 CORS 挡死',
);

// 钉住这次修复本身：导出/打印服务（Config.WorksheetDownUrl）两条都得在。
// 尾斜杠不能统一加 —— 该配置项的值是裸的 `https://host:8880/excelapi`，
// 写成 '/excelapi/' 就匹配不上，导出会照旧发绝对地址、照旧被 CORS 挡死。
assert.ok(
  rewritePrefixes.includes('/excelapi'),
  "REWRITE_PREFIXES 里缺 '/excelapi'（注意：不带尾斜杠），dev 下导出 Excel / 导出 Word / 打印模板会 CORS 失败",
);
assert.ok(proxyPaths.includes('/excelapi/'), "proxyConfigs 里缺 path '/excelapi/'");

// favicon 的 dev/生产对齐：generate.js 生成的是写死的 /favicon.png，
// 生产由 nginx 的 subs_filter 换成 ProjectLogo 下那张。dev 靠这条转发达到同样效果。
assert.ok(
  /name: 'favicon'[\s\S]{0,200}?replace: '\/file\/mdpic\/ProjectLogo\/favicon\.png'/.test(source),
  "proxyConfigs 里缺 favicon 那条（/favicon.png → /file/mdpic/ProjectLogo/favicon.png），dev 下只会显示默认图标",
);

// 桌面现代化入口分流合同（与 docker/nginx.conf + docker/rewrite.setting + docker/portal.rewrite.setting 100% 统一）：
// 完整复放多跳 302 重定向链直至最终交付 HTML，验证两端同名单、同跳转、同最终交付 HTML。
{
  const serveModule = require('./serve.ts') as {
    NGINX_MOBILE_UA_PATTERN_1: string;
    NGINX_MOBILE_UA_PATTERN_2: string;
    DESKTOP_MODERN_EXTRA_BLOCK_UA_PATTERN: string;
    createRequestHandlers: () => (
      req: { url: string; headers?: Record<string, string> },
      res: {
        statusCode: number;
        writeHead: (code: number, headers?: Record<string, string>) => void;
        end: (body?: string) => void;
      },
      next: () => void,
    ) => unknown;
  };
  const ciUtils = require('./utils.ts') as {
    parseNginxRewriteConf: (
      confPathList: readonly string[],
    ) => Array<{ match: string; redirect: string; ignoreCase: boolean }>;
  };
  const requestHandler = serveModule.createRequestHandlers();
  const nginxRewrites = ciUtils.parseNginxRewriteConf([
    path.join(__dirname, '../docker/rewrite.setting'),
    path.join(__dirname, '../docker/portal.rewrite.setting'),
  ]);

  const desktopUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36';
  const iphoneUa =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
  const androidMobileUa =
    'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/116.0.0.0 Mobile Safari/537.36';
  const kindleUa = 'Mozilla/5.0 (Linux; U; en-us; KFAPWI Build/JDQ39) AppleWebKit/535.19 Silk/3.13 Safari/535.19 Kindle/3.0';
  const symbianUa = 'Mozilla/5.0 (SymbianOS/9.4; Series60/5.0 Nokia5800d-1/60.0.003) AppleWebKit/525';
  const lgU8120Ua = 'LG/U8120/v1.0';
  const mingdaoAndroid103Ua =
    'Mozilla/5.0 (Linux; Android 13; PEQM00) AppleWebKit/537.36 Chrome/103.0.5060.129 Mobile Safari/537.36 Mingdao Application';
  const androidTabletUa =
    'Mozilla/5.0 (Linux; Android 13; SM-X900) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
  const androidTabletProductionUa =
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
  const ipadUa = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/604.1';
  const ipadMobileSafariUa =
    'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
  const openHarmonyPhoneUa =
    'Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36';
  const openHarmonyTabletUa =
    'Mozilla/5.0 (Tablet; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36';
  const openHarmonyPcUa =
    'Mozilla/5.0 (PC; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36';

  const dispatchServeOnce = (url: string, userAgent = desktopUa) => {
    const req = { url, headers: { 'user-agent': userAgent } };
    let statusCode = 200;
    let headers: Record<string, string> = {};
    let ended = false;
    let nextCalled = false;
    const res = {
      statusCode: 200,
      writeHead(code: number, hdrs?: Record<string, string>) {
        statusCode = code;
        headers = hdrs ?? {};
      },
      end() {
        ended = true;
      },
    };
    requestHandler(req, res, () => {
      nextCalled = true;
    });
    return { url: req.url, statusCode, headers, ended, nextCalled };
  };

  const resolveServeChain = (startUrl: string, userAgent: string) => {
    let url = startUrl;
    const hops: string[] = [];
    for (let i = 0; i < 6; i++) {
      const res = dispatchServeOnce(url, userAgent);
      if ((res.statusCode === 301 || res.statusCode === 302) && res.headers['Location']) {
        url = res.headers['Location'];
        hops.push(url);
        continue;
      }
      assert.strictEqual(res.nextCalled, true, `CI/serve 最终应落到 HTML 文件，实际: ${JSON.stringify(res)}`);
      return { hops, finalHtml: res.url.replace(/^\/files\//, '') };
    }
    throw new Error(`CI/serve 重定向循环: ${startUrl} -> ${hops.join(' -> ')}`);
  };

  // 解析 docker/nginx.conf 中 location / 块并逐字节校验两条 UA 正则完全相等
  const nginxConf = fs.readFileSync(path.join(__dirname, '../docker/nginx.conf'), 'utf8');
  const rootLocationMatch = nginxConf.match(/location \/ \{([\s\S]*?)include rewrite\.setting;/);
  assert.ok(rootLocationMatch && rootLocationMatch[1], '未在 docker/nginx.conf 找到 location / 块');
  const rootLocation = rootLocationMatch[1];

  const nginxUaPatterns = [...rootLocation.matchAll(/if \(\$http_user_agent ~\* "([^"]+)"\)/g)].map(m => m[1] ?? '');
  assert.strictEqual(
    serveModule.NGINX_MOBILE_UA_PATTERN_1,
    nginxUaPatterns[0],
    'CI/serve.ts NGINX_MOBILE_UA_PATTERN_1 必须与 docker/nginx.conf 第 1 条 $mobile 正则逐字节一致',
  );
  assert.strictEqual(
    serveModule.NGINX_MOBILE_UA_PATTERN_2,
    nginxUaPatterns[1],
    'CI/serve.ts NGINX_MOBILE_UA_PATTERN_2 必须与 docker/nginx.conf 第 2 条 $mobile 正则逐字节一致',
  );
  // 严格按 Nginx ngx_http_arg 原生语义读取原始查询参数（键名忽略大小写、值不 URL 解码）
  const readNginxRawArg = (rawUrl: string, key: string): string => {
    const qIdx = rawUrl.indexOf('?');
    if (qIdx < 0) return '';
    const hashIdx = rawUrl.indexOf('#', qIdx + 1);
    const rawQuery = hashIdx >= 0 ? rawUrl.slice(qIdx + 1, hashIdx) : rawUrl.slice(qIdx + 1);
    const target = key.toLowerCase();
    for (const part of rawQuery.split('&')) {
      if (!part) continue;
      const eqIdx = part.indexOf('=');
      if (eqIdx < 0) continue;
      if (part.slice(0, eqIdx).toLowerCase() === target) {
        return part.slice(eqIdx + 1);
      }
    }
    return '';
  };

  const evalNginxOnce = (rawUrl: string, ua: string): { redirect?: string; html?: string } => {
    const parsed = new URL(rawUrl, 'http://md.md');
    const pathname = parsed.pathname;
    const search = parsed.search;
    const pcSlide = readNginxRawArg(rawUrl, 'pc_slide');
    const vars: Record<string, string> = { mobile: '0' };

    const blockRe =
      /set \$(mobile) (?:"([^"]*)"|'([^']*)'|([^\s;]+));|if \(\$(http_user_agent|arg_pc_slide|request_uri|mobile)\s*(~\*|=|~)\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\)\s*\{([^}]*)\}/g;

    for (const m of rootLocation.matchAll(blockRe)) {
      if (m[1]) {
        vars[m[1]] = m[2] ?? m[3] ?? m[4] ?? '';
        continue;
      }
      const lhs = m[5] ?? '';
      const op = m[6] ?? '';
      const rhs = m[7] ?? m[8] ?? m[9] ?? '';
      const body = m[10] ?? '';

      let cond = false;
      if (lhs === 'http_user_agent' && op === '~*') cond = new RegExp(rhs, 'i').test(ua);
      else if (lhs === 'arg_pc_slide' && op === '=') cond = pcSlide === rhs;
      else if (lhs === 'request_uri' && op === '~') cond = new RegExp(rhs).test(rawUrl);
      else if (op === '=') cond = (vars[lhs] ?? '') === rhs;

      if (!cond) continue;

      const setMatch = body.match(/set \$(mobile) (?:"([^"]*)"|'([^']*)'|([^\s;]+));/);
      if (setMatch && setMatch[1]) {
        vars[setMatch[1]] = setMatch[2] ?? setMatch[3] ?? setMatch[4] ?? '';
      }
      for (const rw of body.matchAll(/rewrite\s+(?:"([^"]+)"|(\S+))\s+(\S+)\s+redirect;/g)) {
        const rawPattern = rw[1] ?? rw[2] ?? '';
        const target = rw[3] ?? '';
        const ignoreCase = rawPattern.includes('(?i)');
        const pattern = rawPattern.replace('(?i)', '');
        if (new RegExp(pattern, ignoreCase ? 'i' : '').test(pathname)) {
          return { redirect: `${target}${search}` };
        }
      }
    }

    for (const rule of nginxRewrites) {
      if (new RegExp(rule.match, rule.ignoreCase ? 'i' : '').test(pathname)) {
        return { html: rule.redirect.replace(/^\//, '') };
      }
    }
    throw new Error(`Nginx 未匹配到任何 rewrite 规则: ${rawUrl}`);
  };

  const resolveNginxChain = (startUrl: string, ua: string) => {
    let url = startUrl;
    const hops: string[] = [];
    for (let i = 0; i < 6; i++) {
      const step = evalNginxOnce(url, ua);
      if (step.redirect) {
        url = step.redirect;
        hops.push(url);
        continue;
      }
      assert.ok(step.html);
      return { hops, finalHtml: step.html };
    }
    throw new Error(`Nginx 重定向循环: ${startUrl} -> ${hops.join(' -> ')}`);
  };

  // 完整矩阵：逐条验证 CI/serve 与 Nginx 的跳转次数、首跳目标与最终交付 HTML 100% 一致
  const matrix: Array<{
    label: string;
    url: string;
    ua: string;
    expectedHops: number;
    expectedFirstHop?: string;
    expectedHtml: string;
  }> = [
    { label: '桌面 Chrome (/desktop-modern)', url: '/desktop-modern', ua: desktopUa, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: '桌面 Chrome (/desktop-modern.html)', url: '/desktop-modern.html?tab=1', ua: desktopUa, expectedHops: 1, expectedFirstHop: '/dashboard?tab=1', expectedHtml: 'index.html' },
    { label: 'PC OpenHarmony', url: '/desktop-modern.html', ua: openHarmonyPcUa, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: 'iPhone', url: '/desktop-modern.html', ua: iphoneUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: 'Android Mobile', url: '/desktop-modern.html', ua: androidMobileUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: 'Kindle', url: '/desktop-modern.html', ua: kindleUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: 'Symbian', url: '/desktop-modern.html', ua: symbianUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: 'LG/U8120', url: '/desktop-modern.html', ua: lgU8120Ua, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: 'Mingdao Application', url: '/desktop-modern.html', ua: mingdaoAndroid103Ua, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: '桌面 UA + pc_slide=true', url: '/desktop-modern.html?pc_slide=true', ua: desktopUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard?pc_slide=true', expectedHtml: 'mobile.html' },
    { label: '桌面 UA + 大写 PC_SLIDE=true', url: '/desktop-modern.html?PC_SLIDE=true', ua: desktopUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard?PC_SLIDE=true', expectedHtml: 'mobile.html' },
    { label: '桌面 UA + 编码 pc_slide=%74rue（不解码，不拦截）', url: '/desktop-modern.html?pc_slide=%74rue', ua: desktopUa, expectedHops: 1, expectedFirstHop: '/dashboard?pc_slide=%74rue', expectedHtml: 'index.html' },
    { label: 'Android 平板（不含 Mobile）', url: '/desktop-modern.html', ua: androidTabletUa, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: '线上 Android 10 平板', url: '/app/my', ua: androidTabletProductionUa, expectedHops: 0, expectedHtml: 'index.html' },
    { label: 'iPad', url: '/desktop-modern.html', ua: ipadUa, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: 'iPad Mobile Safari', url: '/desktop-modern.html', ua: ipadMobileSafariUa, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: 'OpenHarmony Phone', url: '/desktop-modern.html', ua: openHarmonyPhoneUa, expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    { label: 'OpenHarmony Tablet', url: '/desktop-modern.html', ua: openHarmonyTabletUa, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: 'OpenHarmony Tablet + Mobile', url: '/desktop-modern.html', ua: `${openHarmonyTabletUa} Mobile`, expectedHops: 1, expectedFirstHop: '/dashboard', expectedHtml: 'index.html' },
    { label: '其他 Mobile 浏览器', url: '/desktop-modern.html', ua: 'Mozilla/5.0 Mobile Safari/537.36', expectedHops: 1, expectedFirstHop: '/mobile/dashboard', expectedHtml: 'mobile.html' },
    ...['Mingdao Application', 'MiniProgram', 'Feishu TTWebView'].map(host => ({
      label: `Android 平板 ${host}`,
      url: '/desktop-modern.html',
      ua: `${androidTabletUa} ${host}`,
      expectedHops: 1,
      expectedFirstHop: '/mobile/dashboard',
      expectedHtml: 'mobile.html',
    })),
    { label: 'Mingdao Application + ?source=portaluser', url: '/desktop-modern.html?source=portaluser', ua: mingdaoAndroid103Ua, expectedHops: 1, expectedFirstHop: '/dashboard?source=portaluser', expectedHtml: 'index.html' },
  ];

  for (const c of matrix) {
    const serveChain = resolveServeChain(c.url, c.ua);
    const nginxChain = resolveNginxChain(c.url, c.ua);

    assert.strictEqual(nginxChain.hops.length, c.expectedHops, `Nginx「${c.label}」跳转次数应为 ${c.expectedHops}，实际: ${nginxChain.hops.join(' -> ')}`);
    assert.strictEqual(serveChain.hops.length, c.expectedHops, `CI/serve「${c.label}」跳转次数应为 ${c.expectedHops}，实际: ${serveChain.hops.join(' -> ')}`);
    if (c.expectedFirstHop) {
      assert.strictEqual(nginxChain.hops[0], c.expectedFirstHop, `Nginx「${c.label}」首跳目标不符`);
      assert.strictEqual(serveChain.hops[0], c.expectedFirstHop, `CI/serve「${c.label}」首跳目标不符`);
    }
    assert.strictEqual(nginxChain.finalHtml, c.expectedHtml, `Nginx「${c.label}」最终交付 HTML 不符`);
    assert.strictEqual(serveChain.finalHtml, c.expectedHtml, `CI/serve「${c.label}」最终交付 HTML 不符`);
    assert.strictEqual(serveChain.finalHtml, nginxChain.finalHtml, `CI/serve 与 Nginx 在「${c.label}」下最终交付 HTML 不一致`);
  }

  // 普通桌面路径与共用主入口的受保护路径均交付 /files/index.html。
  for (const indexUrl of ['/dashboard?pd_modern=0', '/dashboard', '/portal/app/1', '/printForm/1']) {
    for (const ua of [desktopUa, mingdaoAndroid103Ua]) {
      const result = dispatchServeOnce(indexUrl, ua);
      assert.strictEqual(result.nextCalled, true, `${indexUrl} 应交给主入口重写`);
      assert.strictEqual(result.url, '/files/index.html');
    }
  }
}

console.log(`serve proxy tests passed (${rewritePrefixes.length} rewrite prefixes, ${proxyPaths.length} proxy paths, desktop-modern routing verified)`);
