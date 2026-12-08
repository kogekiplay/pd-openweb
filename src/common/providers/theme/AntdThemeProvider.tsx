import type { PropsWithChildren } from 'react';
import AntdConfigProvider from './AntdConfigProvider';

export default function AntdThemeProvider({ children }: PropsWithChildren) {
  return <AntdConfigProvider>{children}</AntdConfigProvider>;
}
