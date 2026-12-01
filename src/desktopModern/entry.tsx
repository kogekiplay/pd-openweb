import './index.less';
import { mountMainApp } from 'src/router/mountApp';
import { DesktopModernScopeObserver, normalizeDesktopModernEntryUrl } from './bootstrap';

normalizeDesktopModernEntryUrl();
mountMainApp(<DesktopModernScopeObserver />);
