const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parser, readSource, transformFileSync } = require('../../scripts/spec-harness.ts');

const projectRoot = path.resolve(__dirname, '../..');
const files = [
  'src/pages/Mobile/components/TabBar/index.js',
  'src/pages/Mobile/Members/ChangeRole/index.js',
  'src/pages/Mobile/Members/List/index.js',
  'src/pages/Mobile/Members/index.js',
  'src/pages/Mobile/MyHome/index.js',
  'src/pages/Admin/app/exclusiveComp/container/DataBase.jsx',
  'src/pages/agent/AgentLand.jsx',
];
const mobileIndexFile = 'src/pages/Mobile/index.jsx';
const preallFile = 'src/common/preall.js';
const publicWorksheetActionFile = 'src/pages/PublicWorksheet/action.js';
const prePayorderFile = 'src/pages/Admin/pay/PrePayorder/index.js';
const calendarShareFile = 'src/pages/calendar/share/index.jsx';
const pathToRegexpFiles = [
  {
    file: 'src/socket/customNotice/index.js',
    direct: 'integrationParams(location.pathname)',
    normalized: 'integrationParams(getPathWithoutSubPath(location.pathname))',
  },
  {
    file: 'src/pages/invoice/InvoiceApply/index.jsx',
    direct: 'invoiceParams(location.pathname)',
    normalized: 'invoiceParams(getPathWithoutSubPath(location.pathname))',
  },
  {
    file: 'src/pages/Admin/pay/OrderPay/index.js',
    direct: 'fn(location.pathname)',
    normalized: 'fn(getPathWithoutSubPath(location.pathname))',
  },
];

function walk(node, visitor) {
  if (!node || typeof node !== 'object') return;

  visitor(node);

  Object.keys(node).forEach(key => {
    if (key === 'loc' || key === 'start' || key === 'end') return;

    const value = node[key];

    if (Array.isArray(value)) {
      value.forEach(child => walk(child, visitor));
    } else if (value && typeof value.type === 'string') {
      walk(value, visitor);
    }
  });
}

function getMemberExpressionName(node) {
  if (!node) return '';
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'ThisExpression') return 'this';
  if (node.type === 'MemberExpression') {
    return `${getMemberExpressionName(node.object)}.${getMemberExpressionName(node.property)}`;
  }

  return '';
}

function isHistoryRootNavigation(node) {
  const historyObject = getMemberExpressionName(node.callee && node.callee.object);

  return (
    node.type === 'CallExpression' &&
    node.callee &&
    node.callee.type === 'MemberExpression' &&
    (historyObject === 'history' || historyObject.endsWith('.history')) &&
    node.callee.property &&
    ['push', 'replace'].includes(node.callee.property.name) &&
    node.arguments[0] &&
    ((node.arguments[0].type === 'StringLiteral' && node.arguments[0].value.startsWith('/')) ||
      (node.arguments[0].type === 'TemplateLiteral' &&
        node.arguments[0].quasis[0] &&
        node.arguments[0].quasis[0].value.raw.startsWith('/')))
  );
}

const violations = [];

files.forEach(file => {
  const source = readSource(projectRoot, file);
  const ast = parser.parse(source, {
    sourceType: 'module',
    plugins: ['jsx', 'classProperties'],
  });

  walk(ast, node => {
    if (isHistoryRootNavigation(node)) {
      violations.push(`${file}:${node.loc.start.line}`);
    }
  });
});

{
  const source = readSource(projectRoot, mobileIndexFile);
  const ast = parser.parse(source, {
    sourceType: 'module',
    plugins: ['jsx', 'classProperties'],
  });
  const checks = {
    importsGetPathWithoutSubPath: false,
    normalizesMobileFallbackPathname: false,
  };

  walk(ast, node => {
    if (
      node.type === 'ImportDeclaration' &&
      node.source.value === 'src/utils/common' &&
      node.specifiers.some(specifier => specifier.imported && specifier.imported.name === 'getPathWithoutSubPath')
    ) {
      checks.importsGetPathWithoutSubPath = true;
    }

    if (
      node.type === 'VariableDeclarator' &&
      node.id &&
      node.id.name === 'pathname' &&
      node.init &&
      node.init.type === 'CallExpression' &&
      node.init.callee.name === 'getPathWithoutSubPath' &&
      node.init.arguments[0] &&
      node.init.arguments[0].type === 'MemberExpression' &&
      node.init.arguments[0].object.name === 'location' &&
      node.init.arguments[0].property.name === 'pathname'
    ) {
      checks.normalizesMobileFallbackPathname = true;
    }
  });

  assert.deepStrictEqual(checks, {
    importsGetPathWithoutSubPath: true,
    normalizesMobileFallbackPathname: true,
  });
}

{
  const source = readSource(projectRoot, preallFile);

  assert(!source.includes('md.global.Config.WebUrl + location.pathname + search'));
  assert(!source.includes('md.global.Config.WebUrl + `/portal/${md.global.Account.appId}`'));
  assert(!source.includes("md.global.Config.WebUrl + '/dashboard'"));
  assert(
    !source.includes(
      "md.global.Config.WebUrl.replace(/\\/+$/, '') + getPathWithoutSubPath(location.pathname) + search",
    ),
  );
  assert(!source.includes('`${location.search}&sys_lang=${sysDefaultLang}`'));
  assert(source.includes("url.searchParams.set('sys_lang', sysDefaultLang);"));
  // 7.5.3 replaces the language intermediary so Back cannot recreate the language redirect loop.
  assert(source.includes('location.replace(pathCompletion(`${url.pathname}${url.search}`));'));
  // Identity switches must cross namespaces; staying in /portal recreates the reload loop.
  assert(source.includes('getPortalIdentityRedirect({'));
  assert(source.includes('location.href = identityRedirect;'));
  assert(!source.includes("location.href = pathCompletion('/dashboard');"));
}

{
  const source = readSource(projectRoot, publicWorksheetActionFile);

  assert(!source.includes('`${md.global.Config.WebUrl}${url}ReturnUrl=${encodeURIComponent(location.href)}`'));
  assert(source.includes('location.href = pathCompletion(`${url}ReturnUrl=${encodeURIComponent(location.href)}`);'));

  const module = { exports: {} };
  const compiled = transformFileSync(path.join(projectRoot, 'src/pages/PublicWorksheet/action.ts'));
  new Function('module', 'exports', 'require', compiled.code)(module, module.exports, () => ({}));
  const { buildWeixinAuthUrl } = module.exports as {
    buildWeixinAuthUrl(webUrl: string, deploymentPath: string, returnUrl: string, authUrl: string, time: number): string;
  };
  const template = fs.readFileSync(path.join(projectRoot, 'src/html-templates/weixinAuth.html'), 'utf8');
  const script = template.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert(script);
  const runIntermediary = new Function('location', script);
  const redirect = (href: string) => {
    let target: URL | undefined;
    runIntermediary({ href, replace(url: string) { target = new URL(url); } });
    assert(target, `No redirect from ${href}`);
    return target;
  };
  const auth = 'https://open.weixin.qq.com/connect/oauth2/authorize?appid=app&redirect_uri=custom&scope=snsapi_userinfo&state=server%2Bstate#wechat_redirect';
  for (const [webUrl, deploymentPath, formPath, expectedPath] of [
    ['https://form.example/', '', '/form/key', '/weixinAuth'],
    ['https://form.example/', '/mount', '/mount/form/key', '/mount/weixinAuth'],
    ['https://form.example/', '/mount/', '/mount/form/key', '/mount/weixinAuth'],
    ['https://form.example/mount', '/mount', '/mount/form/key', '/mount/weixinAuth'],
    ['https://form.example/mount/', '/mount/', '/mount/form/key', '/mount/weixinAuth'],
    ['https://form.example/mount-point/', '/mount', '/mount/form/key', '/mount/mount-point/weixinAuth'],
    ['https://callback.example/', '', '/portal/form/key', '/weixinAuth'],
    ['https://callback.example/mount/', '/mount', '/mount/portal/form/key', '/mount/weixinAuth'],
  ] as const) {
    const original = new URL(`https://form.example${formPath}?lang=zh&x=%2526%3D%3F%2B%23&x=中文#填写%20%26%3F`);
    const first = new URL(buildWeixinAuthUrl(webUrl, deploymentPath, original.href, auth, 123));
    assert.equal(first.origin, new URL(webUrl).origin);
    assert.equal(first.pathname, expectedPath);
    assert.deepEqual([...first.searchParams.keys()], ['authUrl']);
    const authorization = redirect(first.href);
    assert.equal(authorization.origin, 'https://open.weixin.qq.com');
    assert.equal(authorization.hash, '#wechat_redirect');
    assert.equal(authorization.searchParams.get('state'), 'server+state');
    const callback = new URL(authorization.searchParams.get('redirect_uri') || '');
    assert.equal(callback.origin, first.origin);
    assert.equal(callback.pathname, expectedPath);
    assert.equal(callback.searchParams.get('returnUrl'), original.href);
    callback.searchParams.set('code', '微信+#&=%');
    callback.searchParams.set('state', '返 回%2B');
    const roundTrip = redirect(callback.href);
    assert.equal(roundTrip.origin, original.origin);
    assert.equal(roundTrip.pathname, original.pathname);
    assert.equal(roundTrip.hash, original.hash);
    assert.deepEqual([...roundTrip.searchParams], [
      ...original.searchParams,
      ['time', '123'],
      ['code', '微信+#&=%'],
      ['state', '返 回%2B'],
    ]);
  }
}

{
  const source = readSource(projectRoot, prePayorderFile);
  const orderpayPathCompletion = ['pathCompletion(`/', 'orderpay/${orderId}`)'].join('');

  assert(source.includes('`${md.global.Config.WebUrl}orderpay/${orderId}`'));
  assert(!source.includes(orderpayPathCompletion));
}

{
  const source = readSource(projectRoot, calendarShareFile);

  assert(!source.includes("md.global.Config.WebUrl + 'images/calendar/sharelogo.png'"));
  assert(source.includes("imgUrl: '/staticfiles/images/calendar/sharelogo.png'"));
}

pathToRegexpFiles.forEach(({ file, direct, normalized }) => {
  const source = readSource(projectRoot, file);

  assert(!source.includes(direct), `${file} should not pass location.pathname directly to path-to-regexp`);
  assert(source.includes(normalized), `${file} should normalize pathname before path-to-regexp match`);
});

assert.deepStrictEqual(violations, []);

console.log('subPath navigation tests passed');
