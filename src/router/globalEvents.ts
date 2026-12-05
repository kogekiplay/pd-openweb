import _ from 'lodash';
import { compatibleWorksheetRoute } from 'src/pages/Portal/util.js';
import { browserIsMobile, emitter, getDefaultThemeMode, getPathWithoutSubPath, setBodyThemeMode } from 'src/utils/common';
import { getStoredThemeMode, hasStoredThemeMode, setStoredThemeMode } from 'src/utils/platform/theme/themeStorage';
import { navigateTo } from './navigateTo';

export interface ShortcutEventLike {
  key?: string;
  keyCode?: number;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
  target?: EventTarget | null;
}

export interface ShortcutContextOptions {
  isMobile?: boolean;
  isPortal?: boolean;
  isPublicApp?: boolean;
  hasEditingCell?: boolean;
  activeElement?: EventTarget | null;
}

export function isEditableShortcutTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  const tagName = typeof el.tagName === 'string' ? el.tagName.toLowerCase() : '';
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }
  if (el.isContentEditable) {
    return true;
  }
  if (typeof el.getAttribute === 'function') {
    const contentEditable = el.getAttribute('contenteditable');
    if (contentEditable === '' || contentEditable === 'true') {
      return true;
    }
    if (el.getAttribute('role') === 'textbox') {
      return true;
    }
  }
  if (typeof el.closest === 'function') {
    if (el.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"]')) {
      return true;
    }
  }
  return false;
}

export function resolveGlobalSearchShortcut(
  event: ShortcutEventLike,
  options: ShortcutContextOptions = {},
): 'toggle' | 'open' | null {
  if (
    options.isMobile ||
    options.isPortal ||
    options.isPublicApp ||
    event.defaultPrevented ||
    event.isComposing ||
    event.keyCode === 229
  ) {
    return null;
  }

  const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';

  if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && key === 'k') {
    return 'toggle';
  }

  if (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && key === 'f') {
    if (options.hasEditingCell) return null;
    if (isEditableShortcutTarget(event.target) || isEditableShortcutTarget(options.activeElement)) {
      return null;
    }
    return 'open';
  }

  return null;
}

export function buildGlobalSearchMatchFromPathname(pathname: string): { params: { appId?: string } } {
  const normalized = getPathWithoutSubPath(pathname || '/');
  const match = /^\/app\/([^/]+)/.exec(normalized);
  const candidate = match?.[1];
  if (candidate && candidate !== 'my' && candidate !== 'lib') {
    return { params: { appId: candidate } };
  }
  return { params: {} };
}

let globalSearchShortcutInited = false;
export const initGlobalSearchShortcut = () => {
  if (globalSearchShortcutInited) return;
  globalSearchShortcutInited = true;

  window.addEventListener('keydown', e => {
    const action = resolveGlobalSearchShortcut(e, {
      isMobile: browserIsMobile(),
      isPortal: Boolean(_.get(window, 'md.global.Account.isPortal')),
      isPublicApp: Boolean(window.isPublicApp),
      hasEditingCell: Boolean(window.hasEditingCell),
      activeElement: document.activeElement,
    });
    if (!action) return;

    e.preventDefault();
    const match = buildGlobalSearchMatchFromPathname(window.location.pathname);
    // 严格动态懒加载，绝不顶层静态引入 GlobalSearch 以免拉入首屏同步包
    void import('src/pages/PageHeader/components/GlobalSearch').then(mod => {
      if (action === 'toggle') {
        mod.toggleGlobalSearch({ match });
      } else {
        mod.default({ match });
      }
    });
  });
};

let escCloseInited = false;
export const initEscClose = () => {
  if (escCloseInited) return;
  escCloseInited = true;
  window.closeindex = 0;
  window.closeFns = {};
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      // 弹窗内存在正在编辑单元格时不触发esc关闭弹窗
      if (e.target?.classList?.contains('stopPropagation')) {
        return;
      }

      const activeElement = document.activeElement;
      const activeElementTagName = activeElement && activeElement.tagName && activeElement.tagName.toLowerCase();

      if (
        (activeElementTagName === 'input' || activeElementTagName === 'textarea') &&
        activeElement &&
        (activeElement.getAttribute('class') || '').indexOf('escclose') > -1
      ) {
        activeElement.blur();
      } else {
        const fnitem = _.maxBy(
          Object.keys(window.closeFns).map(k => window.closeFns[k]),
          'index',
        );

        if (
          fnitem &&
          /(workSheetNewRecord|createRecordSideMask|workSheetRecordInfo|fillRecordControls)/.test(fnitem.className) &&
          window.hasEditingCell
        ) {
          return;
        }

        if (fnitem && typeof fnitem.fn === 'function') {
          fnitem.fn(e);
          if (Object.keys(window.closeFns).length === 0) {
            window.closeindex = 0;
          }
        }
      }
    }
  });
};

export default () => {
  initEscClose();
  initGlobalSearchShortcut();

  const parseUrl = (url: string) => {
    var a = document.createElement('a');
    a.href = url;
    return {
      protocol: a.protocol,
      hostname: a.hostname,
      port: a.port,
      pathname: ('/' + a.pathname).replace('//', '/'),
      search: a.search,
      hash: a.hash,
      origin: a.origin,
    };
  };

  // 验证客户端是否新开窗口
  const checkClientOpenWindow = (url: string) => {
    const clientOpenList = safeParse(localStorage.getItem('clientOpenList'), 'array');
    let isContain = false;

    if (url.indexOf('hr') > -1 || url.indexOf('dossier') > -1 || url.indexOf('public') > -1) return true;

    clientOpenList.forEach(item => {
      if (url.indexOf(item) > -1) {
        isContain = true;
      }
    });

    return isContain;
  };

  $('body').on('click', 'a', function (this: HTMLElement, e) {
    if (e.which !== 1) return;
    if (e.ctrlKey || e.shiftKey || e.metaKey) return;
    if ($(e.target).closest('.mdEditorContent').length) return;
    if ($(e.target).closest('.stopPropagation').length) return;
    const $a = $(this);

    if ($a.attr('download') || $a.attr('rel') === 'external' || (!window.isMDClient && $a.attr('target'))) {
      return;
    }

    const link = $a.attr('href');
    if (!link && link !== '') return;
    const parsedLink = parseUrl(link);
    const currentLink = window.location;

    if (
      parsedLink.protocol !== currentLink.protocol ||
      parsedLink.hostname !== currentLink.hostname ||
      parsedLink.port !== currentLink.port
    ) {
      return;
    }

    if (/\/form|worksheetshare\/\w*/.test(parsedLink.pathname)) {
      return;
    }

    e.preventDefault();

    // 系统消息 有的带protocol和hostname有的不带
    // 从parsedLink里取出pathname, search和hash
    const { pathname, search, hash } = parsedLink;
    let url = `${pathname}${search}${hash}`;

    //外部门户 worksheet老地址兼容处理
    if (md.global.Account.isPortal && url.startsWith('/worksheet/')) {
      compatibleWorksheetRoute(
        url
          .split(/\/worksheet\/(.*)/)
          .filter(o => o)[0]
          .split(/\/(.*)/)[0],
        url.split(/\/row\/(.*)/).filter(o => o)[1],
      );
      return;
    }

    if (window.isMDClient && checkClientOpenWindow(url)) {
      window.open(url);
    } else {
      navigateTo(url);
    }
  });
};

export const initThemeMode = () => {
  if (window.self !== window.top && document.referrer.includes(md.global.Config.HDPUrl)) {
    window.themeModeVisible = false;
    return;
  }

  window.themeModeVisible = true;
  // 主题颜色变化
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const onChangeThemeMode = e => {
    if (!hasStoredThemeMode()) {
      setStoredThemeMode(getDefaultThemeMode());
    }

    const savedThemeMode = getStoredThemeMode(getDefaultThemeMode());
    if (savedThemeMode === 'dark' || savedThemeMode === 'light') {
      window.themeMode = savedThemeMode;
      setBodyThemeMode(window.themeMode);
    } else {
      window.themeMode = e.matches ? 'dark' : 'light';
      setBodyThemeMode(window.themeMode);
      emitter.emit('CHANGE_THEME_MODE', window.themeMode);
    }
  };

  mediaQuery.addEventListener('change', onChangeThemeMode);
  window.onChangeThemeMode = value => {
    if (['dark', 'light'].includes(value)) {
      setStoredThemeMode(value);
      onChangeThemeMode({});
    } else {
      setStoredThemeMode('system');
      onChangeThemeMode(window.matchMedia('(prefers-color-scheme: dark)'));
    }
  };

  onChangeThemeMode(mediaQuery);
};
