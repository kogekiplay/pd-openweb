import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import 'src/common/mdcss/basic.css';
import 'src/common/mdcss/iconfont/mdfont.css';
import preall from 'src/common/preall';

const EmbedContent = lazy(async () => {
  const [{ Provider }, { default: store }, { default: GunterView }] = await Promise.all([
    import(/* webpackChunkName: 'native-embed-redux-provider' */ 'react-redux'),
    import(/* webpackChunkName: 'native-embed-redux-store' */ 'src/redux/configureStore'),
    import(/* webpackChunkName: 'mobile-gunter-view' */ 'worksheet/views/GunterView/mobile'),
  ]);

  return {
    default: function EmbedContent() {
      return (
        <Provider store={store}>
          <GunterView />
        </Provider>
      );
    },
  };
});

function MobileGunter() {
  return (
    <Suspense fallback={null}>
      <EmbedContent />
    </Suspense>
  );
}

const Comp = preall(MobileGunter, { allowNotLogin: false });
const root = createRoot(document.getElementById('app')!);

root.render(<Comp />);
