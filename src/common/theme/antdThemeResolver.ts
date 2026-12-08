import { createContext } from 'react';
import type { ThemeConfig } from 'antd';
import { currentThemeMode, currentThemeSeed } from './applyThemeVars';
import { antdTheme } from './palette';

export type AntdThemeResolver = (seed?: string | null) => ThemeConfig;

export const defaultAntdThemeResolver: AntdThemeResolver = seed => antdTheme(seed || currentThemeSeed(), currentThemeMode());

export const AntdThemeResolverContext = createContext<AntdThemeResolver>(defaultAntdThemeResolver);
