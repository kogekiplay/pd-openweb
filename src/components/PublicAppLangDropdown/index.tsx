import React, { lazy, Suspense, useState } from 'react';
import type { ComponentProps } from 'react';
import { Dropdown, Menu } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import fixedDataApi from 'src/api/fixedData';
import langConfig, { getAppLangCode, getSystemLangKey } from 'src/common/langConfig';
import 'src/pages/Mobile/mobileModal.less';
import { PUBLIC_APP_BASE_LANG } from 'src/utils/app';
import { browserIsMobile } from 'src/utils/common';

const MobilePopup = lazy(() => import('antd-mobile/es/components/popup'));

const Wrapper = styled.div`
  display: inline-flex;
  align-items: center;
  height: 100%;
`;

const MenuWrap = styled(Menu)`
  width: 200px;
  max-height: 380px;
  overflow-y: auto;
`;

const IconWrap = styled(Icon)`
  font-size: var(--font-2xl);
  color: var(--color-text-tertiary);
  cursor: pointer;
  padding: var(--space-1);

  &:hover {
    color: var(--color-primary-text);
  }
`;

const MobileLangContent = styled.div`
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 40px);
  max-height: calc(100dvh - 40px);

  .langList {
    flex: 1;
    padding: 0 var(--space-5) max(var(--space-5), env(safe-area-inset-bottom, 0px));
  }

  .langItem {
    height: 50px;
    font-size: var(--font-lg);
    font-weight: 600;

    .doneIcon {
      color: var(--color-primary);
      font-size: 28px;
    }
  }

  .loading {
    flex: 1;
    min-height: 160px;
  }
`;

const getSysLang = (appLang: string) => {
  const systemLang = getSystemLangKey(appLang);

  if (_.find(langConfig, { key: systemLang })) {
    return systemLang;
  }

  if (_.get(md, 'global.Account.accountId')) {
    return md.global.Account.lang;
  }

  return window.getDefaultLangKey();
};

const updateAppLang = (value: string) => {
  const url = new URL(location.href);
  url.searchParams.set('app_lang', value);
  url.searchParams.set('sys_lang', getSysLang(value));
  location.href = url.href;
};

function getCachedAppLangs(appId: string | undefined) {
  const languages: unknown = Reflect.get(window, `appLangs-${appId}`);
  if (!Array.isArray(languages)) return [];
  return _.uniqBy(
    languages.filter(
      (item: unknown): item is { langCode: string } =>
        !!item &&
        typeof item === 'object' &&
        'langCode' in item &&
        typeof item.langCode === 'string' &&
        !!item.langCode,
    ),
    'langCode',
  );
}

interface PublicAppLangDropdownProps {
  appId?: string | undefined;
  projectId?: string | undefined;
  className?: string | undefined;
  placement?: ComponentProps<typeof Dropdown>['placement'];
}

export default function PublicAppLangDropdown(props: PublicAppLangDropdownProps) {
  const { appId, projectId, className, placement = 'bottomRight' } = props;
  const appLangs = getCachedAppLangs(appId);
  const [loading, setLoading] = useState(false);
  const [langList, setLangList] = useState<Record<string, HapApi.MD.Caching.FixedDataCache.LangConfig>>({});
  const [loaded, setLoaded] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [mobileVisible, setMobileVisible] = useState(false);
  const [mobileOpened, setMobileOpened] = useState(false);

  const loadLangList = () => {
    if (!appId || !projectId || loading || loaded || !appLangs.length) return;

    setLoading(true);
    fixedDataApi
      .loadLangList({
        langCodes: appLangs.map(item => item.langCode),
      })
      .then(list => {
        setLangList(list || {});
        setLoading(false);
        setLoaded(true);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  if (!appId || !projectId || (!loading && !appLangs.length)) {
    return null;
  }

  const currentAppLang = new URL(location.href).searchParams.get('app_lang') || getAppLangCode(getCurrentLang());
  const langOptions = appLangs
    .map(item => ({ key: item.langCode, text: langList[item.langCode]?.localLang || item.langCode }))
    .concat({ key: PUBLIC_APP_BASE_LANG, text: _l('基准语言') });

  if (browserIsMobile()) {
    return (
      <Wrapper className={className}>
        <IconWrap
          icon="language"
          onClick={() => {
            setMobileOpened(true);
            setMobileVisible(true);
            loadLangList();
          }}
        />
        {mobileOpened && (
          <Suspense fallback={null}>
            <MobilePopup
              position="bottom"
              className="mobileModal topRadius publicAppLangMobilePopup"
              visible={mobileVisible}
              onMaskClick={() => setMobileVisible(false)}
              onClose={() => setMobileVisible(false)}
            >
              <MobileLangContent>
                <div className="header flexRow alignItemsCenter">
                  <div>{_l('应用语言')}</div>
                  <div className="closeIcon" onClick={() => setMobileVisible(false)}>
                    <Icon icon="close" className="Font18" />
                  </div>
                </div>
                {loading ? (
                  <div className="loading flexRow alignItemsCenter justifyContentCenter">
                    <LoadDiv size="small" />
                  </div>
                ) : (
                  <div className="langList">
                    {langOptions.map(item => (
                      <div
                        className="langItem flexRow alignItemsCenter"
                        key={item.key}
                        onClick={() => updateAppLang(item.key)}
                      >
                        <div className="flex ellipsis">{item.text}</div>
                        {item.key === currentAppLang && <Icon icon="done" className="doneIcon" />}
                      </div>
                    ))}
                  </div>
                )}
              </MobileLangContent>
            </MobilePopup>
          </Suspense>
        )}
      </Wrapper>
    );
  }

  return (
    <Wrapper className={className}>
      <Dropdown
        popupRender={() => (
          <MenuWrap>
            {loading ? (
              <li className="flexRow alignItemsCenter justifyContentCenter" style={{ height: 36 }}>
                <LoadDiv size="small" />
              </li>
            ) : (
              <React.Fragment>
                {langOptions.map(item => (
                  <Menu.Item
                    key={item.key}
                    className={cx({ active: item.key === currentAppLang })}
                    onClick={() => updateAppLang(item.key)}
                  >
                    <div className="flexRow alignItemsCenter">
                      <div className="flex">{item.text}</div>
                      {item.key === currentAppLang && <Icon icon="done" className="colorPrimary Font19" />}
                    </div>
                  </Menu.Item>
                ))}
              </React.Fragment>
            )}
          </MenuWrap>
        )}
        placement={placement}
        trigger={['click']}
        onOpenChange={value => {
          setTooltipVisible(false);

          if (value) {
            loadLangList();
          }
        }}
      >
        <Tooltip
          title={_l('语言')}
          placement="bottom"
          visible={tooltipVisible}
          onVisibleChange={value => setTooltipVisible(value)}
        >
          <IconWrap icon="language" />
        </Tooltip>
      </Dropdown>
    </Wrapper>
  );
}
