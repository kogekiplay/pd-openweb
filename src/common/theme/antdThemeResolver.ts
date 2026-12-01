import { createContext } from 'react';
import type { ThemeConfig } from 'antd';
import { antdTheme, PLATFORM_PRIMARY } from './palette';

export type AntdThemeResolver = (seed?: string | null) => ThemeConfig;

export const defaultAntdThemeResolver: AntdThemeResolver = seed => antdTheme(seed || PLATFORM_PRIMARY);

export const AntdThemeResolverContext = createContext<AntdThemeResolver>(defaultAntdThemeResolver);
