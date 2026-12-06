import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import retryableComponent from 'src/utils/retryableComponent';

export interface MountMainAppOptions {
  wrapTree?: ((children: ReactNode) => ReactNode) | undefined;
}

const MainApp = retryableComponent(async () => {
  const [
    { unstable_HistoryRouter: Router },
    { Provider },
    { GlobalStoreProvider },
    { default: AntdConfigProvider },
    { antdTheme, PLATFORM_PRIMARY },
    { default: store },
    { default: App },
    { createNavigationHistory },
    { confirmNavigation },
  ] = await Promise.all([
    import('react-router'),
    import('react-redux'),
    import('src/common/GlobalStore'),
    import('src/common/providers/theme/AntdConfigProvider'),
    import('src/common/theme'),
    import('src/redux/configureStore'),
    import('./App'),
    import('./navigationHistory'),
    import('./NavigationPrompt'),
  ]);
  const history = createNavigationHistory(confirmNavigation);

  return {
    default: ({ extraChildren, options }: { extraChildren: ReactNode; options: MountMainAppOptions | undefined }) => {
      const routerTree = (
        <Router history={history as unknown as Parameters<typeof Router>[0]['history']}>
          <App />
          {extraChildren}
        </Router>
      );
      return (
        <Provider store={store}>
          <GlobalStoreProvider>
            <AntdConfigProvider theme={antdTheme(PLATFORM_PRIMARY)}>
              {options?.wrapTree ? options.wrapTree(routerTree) : routerTree}
            </AntdConfigProvider>
          </GlobalStoreProvider>
        </Provider>
      );
    },
  };
});

export function mountMainApp(extraChildren?: ReactNode, options?: MountMainAppOptions): void {
  const container = document.getElementById('app');
  if (!container) throw new Error('Missing #app mount container');
  createRoot(container).render(<MainApp extraChildren={extraChildren} options={options} />);
}
