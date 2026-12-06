import { lazy, Suspense } from 'react';
import 'src/desktopModern/index.less';
import { DesktopModernScopeObserver, normalizeDesktopModernEntryUrl } from 'src/desktopModern/bootstrap';
import { installDesktopSkinSync } from 'src/desktopModern/skinRuntime';
import { mountMainApp } from './mountApp';

const DesktopModernProvider = lazy(() => import('src/desktopModern/DesktopModernProvider'));

normalizeDesktopModernEntryUrl();
installDesktopSkinSync();
mountMainApp(<DesktopModernScopeObserver />, {
  wrapTree: node => (
    <Suspense fallback={null}>
      <DesktopModernProvider>{node}</DesktopModernProvider>
    </Suspense>
  ),
});
