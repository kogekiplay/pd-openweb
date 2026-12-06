import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import { StyleSheetManager } from 'styled-components';
import Icon from 'ming-ui/components/Icon';
import homeAppAjax from 'src/api/homeApp';
import shouldForwardProp from 'src/common/shouldForwardProp';
import { currentThemeSeed } from 'src/common/theme/applyThemeVars';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import { antdTheme } from 'src/common/theme/palette';
import { hasStandaloneRootWrapper, wrapStandaloneRootTree } from 'src/common/theme/standaloneRootHost';
import AppIconTile from 'src/components/AppIconTile';
import { getAppNavigateUrl, transferExternalLinkUrl } from 'src/pages/AppHomepage/AppCenter/utils';
import GlobalSearchAllContent from 'src/pages/globalSearch/containers/GlobalSearchAllContent';
import { buildGlobalSearchUrl, getCurrentProjectId } from 'src/pages/globalSearch/utils';
import { navigateTo } from 'src/router/navigateTo';
import { browserIsMobile } from 'src/utils/common';
import { addBehaviorLog } from 'src/utils/project';
import {
  buildQuickCommands,
  clearSearchHistory,
  isMacPlatform,
  readSearchHistory,
  saveSearchHistory,
  shouldCommitSearchOnInput,
  stepActiveIndex,
  type PaletteQuickCommand,
} from './paletteUtils';
import './index.less';

interface ActiveGlobalSearchHandle {
  close: () => void;
  focus: () => void;
}

let activeGlobalSearchHandle: ActiveGlobalSearchHandle | null = null;

interface RecentAppItem {
  id: string;
  name: string;
  icon?: string | undefined;
  iconUrl?: string | undefined;
  iconColor?: string | undefined;
  pcNaviStyle?: number;
  selectAppItmeType?: number;
  createType?: number;
  urlTemplate?: string | undefined;
  projectId?: string;
}

type ZeroQueryEntry =
  | { type: 'command'; key: string; command: PaletteQuickCommand }
  | { type: 'recent-app'; key: string; app: RecentAppItem }
  | { type: 'history'; key: string; keyword: string };

function GlobalSearchPalette(props: any) {
  const { onClose = _.noop, registerFocus, ...restProps } = props;
  const [inputValue, setInputValue] = useState('');
  const [committedKeyword, setCommittedKeyword] = useState('');
  const [recentApps, setRecentApps] = useState<RecentAppItem[]>([]);
  const [historyList, setHistoryList] = useState<string[]>(() => readSearchHistory());
  const [zeroActiveIndex, setZeroActiveIndex] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const isComposingRef = useRef(false);
  const resultActiveIndexRef = useRef(-1);
  const zeroItemRefs = useRef<Array<HTMLElement | null>>([]);

  const trimmedKeyword = committedKeyword.trim();
  const isZeroQuery = !trimmedKeyword;
  const isMac = useMemo(() => isMacPlatform(), []);
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() => isChartDarkMode());

  useEffect(() => {
    const syncTheme = () => setIsDarkTheme(isChartDarkMode());
    syncTheme();
    return subscribeChartThemeChange(syncTheme);
  }, []);

  const currentThemeMode: 'light' | 'dark' = isDarkTheme ? 'dark' : 'light';

  const quickCommands = useMemo(() => buildQuickCommands(currentThemeMode, _l), [currentThemeMode]);

  const zeroQueryEntries = useMemo<ZeroQueryEntry[]>(() => {
    const list: ZeroQueryEntry[] = quickCommands.map(command => ({
      type: 'command',
      key: `cmd-${command.id}`,
      command,
    }));
    recentApps.forEach(app => {
      list.push({
        type: 'recent-app',
        key: `app-${app.id}`,
        app,
      });
    });
    historyList.forEach(keyword => {
      list.push({
        type: 'history',
        key: `hist-${keyword}`,
        keyword,
      });
    });
    return list;
  }, [quickCommands, recentApps, historyList]);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    if (typeof registerFocus === 'function') {
      registerFocus(focusInput);
    }
    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [focusInput, registerFocus]);

  useEffect(() => {
    const projectId = getCurrentProjectId();
    const isPortal = Boolean(_.get(window, 'md.global.Account.isPortal'));
    if (!projectId || isPortal || window.isPublicApp) return undefined;

    let cancelled = false;
    homeAppAjax
      .recentApps({ projectId }, { silent: true })
      .then(res => {
        if (cancelled || !Array.isArray(res)) return;
        const normalized = res
          .filter((item): item is typeof item & { id: string } => Boolean(item?.id))
          .slice(0, 6)
          .map(item => ({
            id: item.id,
            name: item.name || '',
            icon: item.icon,
            iconUrl: item.iconUrl,
            iconColor: item.iconColor,
            pcNaviStyle: item.pcNaviStyle,
            selectAppItmeType: item.selectAppItmeType,
            createType: item.createType,
            urlTemplate: item.urlTemplate,
            projectId: item.projectId || projectId,
          }));
        setRecentApps(normalized);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const clearResultHighlight = useCallback(() => {
    resultActiveIndexRef.current = -1;
    const container = bodyRef.current;
    if (!container) return;
    container.querySelectorAll('[data-palette-result-item="true"].palette-active').forEach(node => {
      node.classList.remove('palette-active');
      node.removeAttribute('aria-selected');
    });
  }, []);

  useEffect(() => {
    clearResultHighlight();
    if (isZeroQuery) {
      setZeroActiveIndex(zeroQueryEntries.length > 0 ? 0 : -1);
    }
  }, [trimmedKeyword, isZeroQuery, clearResultHighlight, zeroQueryEntries.length]);

  useEffect(() => {
    if (!isZeroQuery || zeroActiveIndex < 0) return;
    const activeEl = zeroItemRefs.current[zeroActiveIndex];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isZeroQuery, zeroActiveIndex]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const openFullSearchPage = useCallback(
    (keyword: string) => {
      const cleaned = keyword.trim();
      if (cleaned) {
        setHistoryList(saveSearchHistory(cleaned));
      }
      navigateTo(buildGlobalSearchUrl({ searchKey: cleaned }));
      handleClose();
    },
    [handleClose],
  );

  const executeZeroQueryEntry = useCallback(
    (entry: ZeroQueryEntry) => {
      if (entry.type === 'command') {
        if (entry.command.kind === 'navigate' && entry.command.path) {
          navigateTo(entry.command.path);
          handleClose();
          return;
        }
        if (entry.command.kind === 'theme' && entry.command.nextThemeMode) {
          if (typeof window['onChangeThemeMode'] === 'function') {
            window['onChangeThemeMode'](entry.command.nextThemeMode);
          }
          handleClose();
          return;
        }
      }

      if (entry.type === 'recent-app') {
        const { app } = entry;
        addBehaviorLog('app', app.id);
        if (app.createType === 1 && app.urlTemplate) {
          window.open(transferExternalLinkUrl(app.urlTemplate, app.projectId || getCurrentProjectId(), app.id));
        } else {
          navigateTo(getAppNavigateUrl(app.id, app.pcNaviStyle, app.selectAppItmeType));
        }
        handleClose();
        return;
      }

      if (entry.type === 'history') {
        setInputValue(entry.keyword);
        setCommittedKeyword(entry.keyword);
        inputRef.current?.focus();
      }
    },
    [handleClose],
  );

  const moveResultHighlight = useCallback((direction: 'next' | 'prev') => {
    const container = bodyRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-palette-result-item="true"]'));
    if (!items.length) {
      resultActiveIndexRef.current = -1;
      return;
    }
    items.forEach(node => {
      node.classList.remove('palette-active');
      node.removeAttribute('aria-selected');
    });
    const nextIdx = stepActiveIndex(resultActiveIndexRef.current, items.length, direction);
    resultActiveIndexRef.current = nextIdx;
    const target = items[nextIdx];
    if (target) {
      target.classList.add('palette-active');
      target.setAttribute('aria-selected', 'true');
      if (typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'nearest' });
      }
    }
  }, []);

  const activateHighlightedResult = useCallback((): boolean => {
    const container = bodyRef.current;
    const idx = resultActiveIndexRef.current;
    if (!container || idx < 0) return false;
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-palette-result-item="true"]'));
    const target = items[idx];
    if (!target) return false;
    if (trimmedKeyword) {
      setHistoryList(saveSearchHistory(trimmedKeyword));
    }
    const anchor = target.querySelector<HTMLAnchorElement>('a[href]');
    if (anchor && anchor.getAttribute('href')) {
      anchor.click();
    } else {
      target.click();
    }
    return true;
  }, [trimmedKeyword]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', onGlobalKeyDown, true);
  }, [handleClose]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    setInputValue(nextValue);
    if (shouldCommitSearchOnInput(isComposingRef.current)) {
      setCommittedKeyword(nextValue);
    }
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false;
    const finalValue = e.currentTarget.value;
    setInputValue(finalValue);
    setCommittedKeyword(finalValue);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isComposingRef.current || e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (isZeroQuery) {
        setZeroActiveIndex(prev => stepActiveIndex(prev, zeroQueryEntries.length, 'next'));
      } else {
        moveResultHighlight('next');
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isZeroQuery) {
        setZeroActiveIndex(prev => stepActiveIndex(prev, zeroQueryEntries.length, 'prev'));
      } else {
        moveResultHighlight('prev');
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (isZeroQuery) {
        const entry = zeroQueryEntries[zeroActiveIndex];
        if (entry) {
          executeZeroQueryEntry(entry);
        }
        return;
      }

      if (activateHighlightedResult()) {
        return;
      }

      if (inputValue.trim()) {
        openFullSearchPage(inputValue);
      }
    }
  };

  const handleClearInput = () => {
    isComposingRef.current = false;
    setInputValue('');
    setCommittedKeyword('');
    clearResultHighlight();
    inputRef.current?.focus();
  };

  const handleMaskClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleClearHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearSearchHistory();
    setHistoryList([]);
  };

  let runningIndex = 0;

  return (
    <div className="globalSearchWrap" role="dialog" aria-modal="true" aria-label={_l('超级搜索')} onClick={handleMaskClick}>
      <div className="globalSearchPalette">
        <div className="paletteInputWrap">
          <Icon icon="search" className="searchIcon Font18" />
          <form className="paletteForm" autoComplete="off" onSubmit={e => e.preventDefault()}>
            <input
              ref={inputRef}
              name="globalSearchInput"
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              onCompositionStart={handleCompositionStart}
              onCompositionEnd={handleCompositionEnd}
              placeholder={_l('搜索应用、记录、联系人或快捷命令...')}
              autoComplete="off"
              spellCheck={false}
              aria-autocomplete="list"
            />
          </form>
          <div className="paletteInputActions">
            {inputValue && (
              <button
                type="button"
                className="paletteActionBtn clearBtn"
                title={_l('清空')}
                aria-label={_l('清空')}
                onClick={handleClearInput}
              >
                <Icon icon="closeelement-bg-circle" className="Font16" />
              </button>
            )}
            <button
              type="button"
              className="paletteActionBtn"
              title={_l('打开结果页')}
              aria-label={_l('打开结果页')}
              onClick={() => openFullSearchPage(inputValue)}
            >
              <Icon icon="launch" className="Font16" />
            </button>
            <button
              type="button"
              className="paletteActionBtn"
              title={_l('关闭')}
              aria-label={_l('关闭')}
              onClick={handleClose}
            >
              <Icon icon="close" className="Font16" />
            </button>
          </div>
        </div>

        <div ref={bodyRef} className={cx('paletteBody', { isZeroQuery })}>
          {isZeroQuery ? (
            <div className="paletteZeroQuery">
              <div className="paletteSection">
                <div className="paletteSectionHeader">
                  <span className="paletteSectionTitle">{_l('快捷导航')}</span>
                </div>
                <div className="paletteSectionList" role="listbox">
                  {quickCommands.map(command => {
                    const entryIndex = runningIndex++;
                    const active = zeroActiveIndex === entryIndex;
                    return (
                      <button
                        key={`cmd-${command.id}`}
                        ref={el => {
                          zeroItemRefs.current[entryIndex] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={cx('paletteCommandItem', { isActive: active })}
                        onMouseEnter={() => setZeroActiveIndex(entryIndex)}
                        onClick={() => executeZeroQueryEntry({ type: 'command', key: `cmd-${command.id}`, command })}
                      >
                        <span className="paletteCommandIcon">
                          <Icon icon={command.icon} className="Font16" />
                        </span>
                        <span className="paletteCommandText">
                          <span className="paletteCommandLabel">{command.label}</span>
                          <span className="paletteCommandDesc">{command.description}</span>
                        </span>
                        <span className="paletteCommandEnter">↵</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {recentApps.length > 0 && (
                <div className="paletteSection">
                  <div className="paletteSectionHeader">
                    <span className="paletteSectionTitle">{_l('最近使用')}</span>
                  </div>
                  <div className="paletteRecentGrid" role="listbox">
                    {recentApps.map(app => {
                      const entryIndex = runningIndex++;
                      const active = zeroActiveIndex === entryIndex;
                      return (
                        <button
                          key={`app-${app.id}`}
                          ref={el => {
                            zeroItemRefs.current[entryIndex] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={active}
                          className={cx('paletteRecentAppItem', { isActive: active })}
                          onMouseEnter={() => setZeroActiveIndex(entryIndex)}
                          onClick={() => executeZeroQueryEntry({ type: 'recent-app', key: `app-${app.id}`, app })}
                        >
                          <AppIconTile
                            icon={app.icon}
                            iconUrl={app.iconUrl}
                            iconColor={app.iconColor}
                            size={28}
                            iconSize={16}
                            radiusToken="sm"
                            variant="app"
                          />
                          <span className="paletteRecentAppName overflow_ellipsis" title={app.name}>
                            {app.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {historyList.length > 0 && (
                <div className="paletteSection">
                  <div className="paletteSectionHeader">
                    <span className="paletteSectionTitle">{_l('最近搜索')}</span>
                    <button type="button" className="paletteSectionClear" onClick={handleClearHistory}>
                      {_l('清空')}
                    </button>
                  </div>
                  <div className="paletteSectionList" role="listbox">
                    {historyList.map(keyword => {
                      const entryIndex = runningIndex++;
                      const active = zeroActiveIndex === entryIndex;
                      return (
                        <button
                          key={`hist-${keyword}`}
                          ref={el => {
                            zeroItemRefs.current[entryIndex] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={active}
                          className={cx('paletteCommandItem', { isActive: active })}
                          onMouseEnter={() => setZeroActiveIndex(entryIndex)}
                          onClick={() => executeZeroQueryEntry({ type: 'history', key: `hist-${keyword}`, keyword })}
                        >
                          <span className="paletteCommandIcon">
                            <Icon icon="search" className="Font15" />
                          </span>
                          <span className="paletteCommandText">
                            <span className="paletteCommandLabel overflow_ellipsis">{keyword}</span>
                          </span>
                          <span className="paletteCommandEnter">↵</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="dialogSearchContent">
              <GlobalSearchAllContent
                searchKeyword={trimmedKeyword}
                disableLegacyKeyNav={true}
                onClose={handleClose}
                {...restProps}
              />
            </div>
          )}
        </div>

        <div className="paletteFooter">
          <div className="paletteHints">
            <span className="paletteHintItem">
              <kbd>↑</kbd>
              <kbd>↓</kbd>
              <span>{_l('选择')}</span>
            </span>
            <span className="paletteHintDot" aria-hidden="true">
              ·
            </span>
            <span className="paletteHintItem">
              <kbd>↵</kbd>
              <span>{_l('打开')}</span>
            </span>
            <span className="paletteHintDot" aria-hidden="true">
              ·
            </span>
            <span className="paletteHintItem">
              <kbd>Esc</kbd>
              <span>{_l('关闭')}</span>
            </span>
          </div>
          <div className="paletteShortcutTag">
            <kbd>{isMac ? '⌘K' : 'Ctrl+K'}</kbd>
          </div>
        </div>
      </div>
    </div>
  );
}

export function isGlobalSearchOpen(): boolean {
  return activeGlobalSearchHandle !== null;
}

export function closeGlobalSearch(): void {
  activeGlobalSearchHandle?.close();
}

export function toggleGlobalSearch(props: Record<string, any> = {}): void {
  if (activeGlobalSearchHandle) {
    activeGlobalSearchHandle.close();
    return;
  }
  openGlobalSearch(props);
}

export default function openGlobalSearch(props: Record<string, any> & { onClose?: (() => void) | undefined } = {}) {
  if (activeGlobalSearchHandle) {
    activeGlobalSearchHandle.focus();
    return;
  }

  const previouslyFocused =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const div = document.createElement('div');
  document.body.appendChild(div);
  const root = createRoot(div);
  let destroyed = false;
  let focusFn: () => void = _.noop;

  const handlePopState = () => {
    if (!browserIsMobile()) {
      destroy();
    }
  };

  function destroy() {
    if (destroyed) return;
    destroyed = true;

    if (activeGlobalSearchHandle === handle) {
      activeGlobalSearchHandle = null;
    }

    window.removeEventListener('popstate', handlePopState);
    if (_.isFunction(props.onClose)) {
      props.onClose();
    }

    queueMicrotask(() => {
      root.unmount();
      if (div.parentNode) {
        div.parentNode.removeChild(div);
      }
      if (previouslyFocused && typeof previouslyFocused.focus === 'function' && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    });
  }

  const handle: ActiveGlobalSearchHandle = {
    close: destroy,
    focus: () => focusFn(),
  };

  activeGlobalSearchHandle = handle;
  window.addEventListener('popstate', handlePopState);

  const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim();
  const snapshotSeed = currentThemeSeed() || primaryColor;

  const content = (
    <StyleSheetManager shouldForwardProp={shouldForwardProp}>
      <GlobalSearchPalette
        {...props}
        registerFocus={(fn: () => void) => {
          focusFn = fn;
        }}
        onClose={destroy}
      />
    </StyleSheetManager>
  );

  root.render(
    hasStandaloneRootWrapper() ? (
      wrapStandaloneRootTree(content, snapshotSeed)
    ) : (
      <ConfigProvider {...(primaryColor ? { theme: antdTheme(primaryColor) } : {})}>{content}</ConfigProvider>
    ),
  );
}
