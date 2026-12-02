import 'src/desktopModern/index.less';
import { DesktopModernScopeObserver, normalizeDesktopModernEntryUrl } from 'src/desktopModern/bootstrap';
import DesktopModernProvider from 'src/desktopModern/DesktopModernProvider';
import { installDesktopSkinSync } from 'src/desktopModern/skinRuntime';
import { mountMainApp } from './mountApp';

normalizeDesktopModernEntryUrl();
installDesktopSkinSync();
mountMainApp(<DesktopModernScopeObserver />, {
  wrapTree: node => <DesktopModernProvider>{node}</DesktopModernProvider>,
});
