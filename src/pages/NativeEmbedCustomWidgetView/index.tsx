import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import 'src/common/mdcss/basic.css';
import 'src/common/mdcss/iconfont/mdfont.css';
import preall from 'src/common/preall';

const EmbedContent = lazy(async () => {
  const [{ Provider }, { default: store }, { default: MobileContainer }] = await Promise.all([
    import(/* webpackChunkName: 'native-embed-redux-provider' */ 'react-redux'),
    import(/* webpackChunkName: 'native-embed-redux-store' */ 'src/redux/configureStore'),
    import(/* webpackChunkName: 'native-embed-widget-container' */ './MobileContainer'),
  ]);

  return {
    default: function EmbedContent() {
      return (
        <Provider store={store}>
          <MobileContainer />
        </Provider>
      );
    },
  };
});

export default function NativeEMbedCustomWidgetView() {
  return (
    <Suspense fallback={null}>
      <EmbedContent />
    </Suspense>
  );
}

const Comp = preall(NativeEMbedCustomWidgetView, { allowNotLogin: false });
const root = createRoot(document.getElementById('app')!);

root.render(<Comp />);
