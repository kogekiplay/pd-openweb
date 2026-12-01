import './index.less';
import { mountMainApp } from 'src/router/mountApp';
import { DesktopModernScopeObserver, normalizeDesktopModernEntryUrl } from './bootstrap';
import DesktopModernProvider from './DesktopModernProvider';
import { installDesktopSkinSync } from './skinRuntime';

normalizeDesktopModernEntryUrl();
installDesktopSkinSync();
mountMainApp(<DesktopModernScopeObserver />, {
  wrapTree: node => <DesktopModernProvider>{node}</DesktopModernProvider>,
});
