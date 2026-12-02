/**
 * 主题引擎的对外出口。
 *
 * 三层，越往下越薄：
 *   palette.ts        纯函数，种子色 -> CSS 变量。唯一有逻辑的地方，被 spec 钉死。
 *   applyThemeVars.ts 写 DOM，无 React。
 *   AppThemeScope.tsx React 侧的挂载点，渲染 null，只有副作用。
 */
export { antdTheme, buildThemeVars, themeVarsToCssText, PLATFORM_PRIMARY } from './palette';
export type { ThemeMode, ThemeVars } from './palette';
export { AntdThemeResolverContext, defaultAntdThemeResolver } from './antdThemeResolver';
export type { AntdThemeResolver } from './antdThemeResolver';
export {
  applyAppTheme,
  applyThemeVars,
  clearThemeVars,
  currentThemeMode,
  currentThemeSeed,
  installPlatformTheme,
  resetToPlatformTheme,
} from './applyThemeVars';
export type { ElementLike } from './applyThemeVars';
export { installStaticHolderTheme } from './staticHolderTheme';
export {
  hasStandaloneRootWrapper,
  notifyThemeAccountContextChanged,
  registerStandaloneRootAdapter,
  resolveStandaloneAntdTheme,
  StandaloneCssVarsContext,
  subscribeThemeAccountContext,
  wrapStandaloneRootTree,
} from './standaloneRootHost';
export type { StandaloneRootAdapter } from './standaloneRootHost';
export { TableDimensionAdapterContext } from './tableDensityContext';
export type { TableDimensionAdapter } from './tableDensityContext';
export {
  default as AppThemeScope,
  getAppIdFromLocation,
  getCachedAppColor,
  setDashboardThemeColor,
  syncThemeFromLocation,
} from './AppThemeScope';
