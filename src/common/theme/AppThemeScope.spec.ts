const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readSource, transformFileSync }: import('../../../scripts/spec-harness').SpecHarness =
  require('../../../scripts/spec-harness.ts');
const compiled = transformFileSync('src/common/theme/index.ts');
assert.ok(compiled?.code);
const themeModule = { exports: {} };
// 静态反馈宿主依赖浏览器端 Antd locale，主题路由测试只使用公共种子契约。
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', compiled.code)(themeModule, themeModule.exports, (id: string) =>
  id === './staticHolderTheme' ? {} : require(id),
);
const { currentThemeSeed, installPlatformTheme, setDashboardThemeColor, syncThemeFromLocation } =
  themeModule.exports as {
    currentThemeSeed: () => string;
    installPlatformTheme: () => void;
    setDashboardThemeColor: (color?: string | null) => void;
    syncThemeFromLocation: () => void;
  };

const platformBlue = '#1677ff';
const pink = '#e91e63';
const appGreen = '#00b96b';
const appId = '12345678-1234-1234-1234-123456789abc';
const appPath = `/app/${appId}`;
const session = new Map<string, string>();
const local = new Map([[`appCache-${appId}`, JSON.stringify({ iconColor: appGreen })]]);
const styles = new Map<string, string>();
const windowStub = { __customSubPath__: '', safeParse: (value: string | null) => (value ? JSON.parse(value) : null) };
const locationStub = { pathname: '/dashboard', search: '' };

Object.defineProperties(globalThis, {
  document: {
    value: {
      documentElement: {
        getAttribute: () => null,
        style: { setProperty: (key: string, value: string) => styles.set(key, value) },
      },
    },
  },
  window: { value: windowStub },
  location: { value: locationStub },
  sessionStorage: {
    value: {
      getItem: (key: string) => session.get(key) ?? null,
      setItem: (key: string, value: string) => session.set(key, value),
      removeItem: (key: string) => session.delete(key),
    },
  },
  localStorage: { value: { getItem: (key: string) => local.get(key) ?? null } },
});

function assertTheme(seed: string) {
  assert.equal(currentThemeSeed(), seed, `${locationStub.pathname}${locationStub.search} 主题种子`);
  assert.equal(styles.get('--color-primary'), seed, `${locationStub.pathname}${locationStub.search} 根节点主色`);
}

function navigate(pathname: string, search = '') {
  Object.assign(locationStub, { pathname, search });
  syncThemeFromLocation();
}

installPlatformTheme();
navigate('/dashboard');
assertTheme(platformBlue);

for (const prefix of ['', '/tenant/hap']) {
  windowStub.__customSubPath__ = prefix;
  for (const route of ['/dashboard', '/app/my', '/app/lib', '/app/lib/', '/favorite', '/app/my/group/project/1/group']) {
    navigate(prefix + route);
    setDashboardThemeColor(pink);
    assertTheme(pink);
    setDashboardThemeColor(null);
    assertTheme(platformBlue);
  }

  navigate(`${prefix}/dashboard`);
  setDashboardThemeColor('  #E91E63  ');
  assertTheme(pink);
  navigate(prefix + appPath);
  assertTheme(appGreen);
  navigate(`${prefix}/dashboard`);
  assertTheme(pink);
  navigate(prefix + appPath);
  setDashboardThemeColor(pink);
  assertTheme(appGreen);
  navigate(`${prefix}/worksheet/formSet/edit/123`);
  assertTheme(appGreen);
  setDashboardThemeColor('#abc');
  assertTheme(appGreen);
  navigate(`${prefix}/dashboard`);
  assertTheme('#aabbcc');
  assert.equal(session.size, 0);
  navigate(`${prefix}/admin`);
  assertTheme(platformBlue);

  navigate(`${prefix}/app/my`, `?appId=${appId}`);
  assertTheme(appGreen);
  setDashboardThemeColor(pink);
  assertTheme(appGreen);
  navigate(`${prefix}/dashboard`, '?appId=uncached');
  assertTheme(platformBlue);
  navigate(`${prefix}/admin`);
  assertTheme(platformBlue);
  assert.equal(session.size, 0);
  setDashboardThemeColor(pink);
  assertTheme(platformBlue);
  navigate(`${prefix}/dashboard-preview`);
  assertTheme(platformBlue);
  navigate(`${prefix}/app/mycompany`);
  assertTheme(platformBlue);
  navigate(`${prefix}/dashboard`);
  assertTheme(pink);

  for (const color of ['#invalid', '', undefined]) {
    setDashboardThemeColor(pink);
    setDashboardThemeColor(color);
    assertTheme(platformBlue);
  }
  navigate(`${prefix}/favorite`);
  assertTheme(platformBlue);
}

windowStub.__customSubPath__ = '/tenant';
navigate('/tenant-admin/dashboard');
setDashboardThemeColor(pink);
assertTheme(platformBlue);
windowStub.__customSubPath__ = appPath;
navigate(`${appPath}/dashboard`);
assertTheme(pink);
navigate(appPath);
assertTheme(platformBlue);

for (const file of [
  'src/common/theme/AppThemeScope.tsx',
  'src/common/theme/index.ts',
  'src/pages/AppHomepage/AppCenter/index.tsx',
]) {
  assert.doesNotMatch(readSource(file), /desktopModern|data-pd-/, file);
}

console.log('PASS AppThemeScope 工作台实时上色、子路径、应用优先、平台回退和公共主题边界');
