import { createRoot } from 'react-dom/client';
import { unstable_HistoryRouter as Router } from 'react-router';
import { Provider } from 'react-redux';
import { GlobalStoreProvider } from 'src/common/GlobalStore';
import AntdConfigProvider from 'src/common/providers/theme/AntdConfigProvider';
import { antdTheme, PLATFORM_PRIMARY } from 'src/common/theme';
import store from 'src/redux/configureStore';
import App from './App';
import { createNavigationHistory } from './navigationHistory';
import { confirmNavigation } from './NavigationPrompt';

const root = createRoot(document.getElementById('app'));
const history = createNavigationHistory(confirmNavigation);

// 全仓原先【没有】根级带 theme 的 ConfigProvider：113 处 ConfigProvider 几乎全是
// button={{ autoInsertSpace: false }} 这种局部配置，不带 theme，嵌套时会继承
// 父级 token，所以在这里加一层是安全的。
//
// 这里只给平台色。应用区域的 antd token 由 src/router/Application/index.tsx
// 里那层 ConfigProvider 覆盖。
root.render(
  <Provider store={store}>
    <GlobalStoreProvider>
      <AntdConfigProvider theme={antdTheme(PLATFORM_PRIMARY)}>
        <Router history={history}>
          <App />
        </Router>
      </AntdConfigProvider>
    </GlobalStoreProvider>
  </Provider>,
);
