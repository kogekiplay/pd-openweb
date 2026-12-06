import { createRoot } from 'react-dom/client';
import 'src/common/mdcss/surface-modern.less';
import AntdThemeProvider from 'src/common/providers/theme/AntdThemeProvider';
import retryableComponent from 'src/utils/retryableComponent';

const PublicWorksheet = retryableComponent(() => import('./PublicWorksheet'));

const root = createRoot(document.querySelector('#app')!);

root.render(
  <AntdThemeProvider>
    <PublicWorksheet />
  </AntdThemeProvider>,
);
