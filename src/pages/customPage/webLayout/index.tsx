import { Fragment, lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { ReactSVG } from 'react-svg';
import { TinyColor } from '@ctrl/tinycolor';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import {
  loadPresetImage,
  normalizePresetImageIndex,
} from 'statistics/components/ChartStyle/components/BgPicker/presetImages';
import { updatePageInfo } from 'src/pages/customPage/redux/action';
import { isLightColor, replaceColor } from 'src/pages/customPage/util';
import type { RootState } from 'src/redux/types';
import { bgImages } from '../components/ConfigSideWrap/bgImages';
import {
  getCustomBgBackgroundSize,
  getPageBgStyleValue,
  hasCustomPageBackground,
} from '../components/ConfigSideWrap/bgStyle';
import WidgetContent from '../components/WidgetContent';

const EditWidget = lazy(() => import('../components/editWidget'));
const WidgetList = lazy(() => import('../components/WidgetList'));

const BgImageWrap = styled(ReactSVG)`
  > div,
  > div > svg {
    height: 100%;
    width: 100%;
  }
`;

const CustomBgImageWrap = styled.div`
  background-position: center;
  background-repeat: no-repeat;
`;

const ContentWrap = styled.div`
  box-sizing: border-box;
  justify-content: center;
  padding: 0 var(--space-2);
  padding-top: var(--space-1);
  background-color: var(--color-background-secondary);
  height: 100%;
  flex: 1;
  overflow: auto;
  &:not(.adjustScreen) {
    scrollbar-gutter: stable;
    /* 自然高度容器由页面统一滚动，避免高度回写期间出现内层滚动条。 */
    .widgetContent.tabs.web,
    .widgetContent.card.web {
      overflow: visible;
    }
  }
  // position: relative;
  &.componentsEmpty {
    display: flex;
    align-items: center;
  }
  .empty {
    .iconWrap {
      box-sizing: border-box;
      width: 130px;
      height: 130px;
      border-radius: 50%;
      margin: 0 auto;
      background-color: var(--bg-color);
      text-align: center;
      padding-top: 35px;
      i {
        font-size: 60px;
        color: var(--color-text-disabled);
      }
    }
    p {
      text-align: center;
      font-size: 15px;
      color: var(--title-color);
    }
  }
  .dragLine {
    position: absolute;
    top: 10px;
    left: 0;
    height: calc(100% - 24px);
    background: var(--auxiliaryLine-color);
    z-index: 0;
    display: none;
  }
  .componentsWrap {
    padding: 0 0 var(--space-1) 0;
    flex: 1;
    position: relative;
  }
  .react-grid-layout {
    position: relative;
    z-index: 1;
  }
`;

const getTabsContainerForCard = (event: MouseEvent | React.MouseEvent) => {
  const tabContainers = document.querySelectorAll('.widgetContent.tabs, .widgetContent.card');
  const otherContainers = [...document.querySelectorAll('.widgetContent')]
    .filter(el => !(el.classList.contains('tabs') || el.classList.contains('card')))
    .map(el => el.parentNode);

  for (let container of otherContainers) {
    if (container!.contains(event.target as Node)) {
      return null;
    }
  }

  for (let container of tabContainers) {
    if (container!.contains(event.target as Node)) {
      return container.querySelector('.tabs') || container.querySelector('.card');
    }
  }

  return null;
};

const getTabsIdentifierId = (classNames = '') => {
  const match = classNames.match(/tabs-([a-f0-9-]+)/) || classNames.match(/card-([a-f0-9-]+)/);
  return match ? match[1] : null;
};

const getTabIdentifierId = (classNames = '') => {
  const match = classNames.match(/tab-([a-f0-9-]+)/);
  return match ? match[1] : null;
};

type WebLayoutProps = {
  config?: any;
  appPkg: any;
  components: any[];
  apk: any;
  updatePageInfo: (data: any) => void;
  [key: string]: any;
};

function WebLayout(props: WebLayoutProps) {
  const {
    editable = true,
    updateWidget = _.noop,
    className = '',
    emptyPlaceholder,
    config,
    imageUrl,
    previewUrl,
    appPkg,
    ...rest
  } = props;
  const [editingWidget, setWidget] = useState({});
  const [presetBgImage, setPresetBgImage] = useState<{ index: number | null; image: string | null }>({
    index: null,
    image: null,
  });
  const $ref = useRef<HTMLDivElement | null>(null);
  const { adjustScreen } = rest;
  const iconColor = appPkg.iconColor || rest.apk.iconColor;
  const pageConfig = replaceColor(config || {}, iconColor);
  const bgStyleValue = getPageBgStyleValue(pageConfig);
  const presetBgImageIndex = bgStyleValue === 'image' ? normalizePresetImageIndex(pageConfig.bgImageIndex) : null;
  const hasPageBg = hasCustomPageBackground(pageConfig, previewUrl || imageUrl);
  const components = props.components || [];
  const bgIsDark = pageConfig.pageBgColor && !isLightColor(pageConfig.pageBgColor);
  const widgetIsDark = pageConfig.widgetBgColor && !isLightColor(pageConfig.widgetBgColor);
  const backgroundColor =
    appPkg.pcNaviStyle === 1 ? pageConfig.darkenPageBgColor || pageConfig.pageBgColor : pageConfig.pageBgColor;
  const lowAlphaIconColor =
    backgroundColor === iconColor ? appPkg.lightColor : new TinyColor(iconColor).setAlpha(0.25).toRgbString();

  useEffect(() => {
    let canceled = false;

    if (presetBgImageIndex) {
      loadPresetImage(presetBgImageIndex)
        .then(image => {
          if (!canceled) {
            setPresetBgImage({ index: presetBgImageIndex, image });
          }
        })
        .catch(_.noop);
    }

    return () => {
      canceled = true;
    };
  }, [presetBgImageIndex]);

  useEffect(() => {
    const componentsWrap = document.querySelector<HTMLElement>('#componentsWrap');

    const handleClickActiveWrap = (event: MouseEvent) => {
      const tabsContainer = getTabsContainerForCard(event);

      if (tabsContainer) {
        const sectionId = getTabsIdentifierId(tabsContainer.className);
        const tabId = (event.target as HTMLElement).classList.contains('tab')
          ? getTabIdentifierId((event.target as HTMLElement).className)
          : getTabIdentifierId(
              _.get(
                tabsContainer.querySelector('.tabsHeader .tab.active') ||
                  tabsContainer.querySelector('.tabsHeader .tab'),
                'className',
              ),
            );
        props.updatePageInfo({
          activeContainerInfo: {
            sectionId,
            tabId,
          },
        });
      } else {
        props.updatePageInfo({
          activeContainerInfo: {},
        });
      }
    };

    if (editable) {
      componentsWrap!.addEventListener('click', handleClickActiveWrap);
    }

    return () => {
      componentsWrap!.removeEventListener('click', handleClickActiveWrap);
    };
  }, []);

  const renderPageBgImage = () => {
    const baseStyle = {
      pointerEvents: 'none' as const,
      top: editable ? 0 : -44,
      height: `calc(100% + ${editable ? 0 : 44}px)`,
    };

    if (bgStyleValue === 'shape') {
      const shape = _.find(bgImages, { name: pageConfig.pageBgImage });

      if (!shape) {
        return null;
      }

      return (
        <BgImageWrap
          className="Absolute w100"
          // color 放 wrapper、注入产物只写 currentColor：react-svg 19 只有 src 变才重注入，
          // 而改页面背景色时 src（pageBgImage）不变，真值写进回调会让整张背景图案的颜色冻住
          //（最刺眼的一档是背景色改成主题色时图案本该转成 lightColor 才看得见，否则几乎消失）。
          // preserveAspectRatio 是常量、不随 props 变，留在回调里是对的。
          style={{
            ...baseStyle,
            color: lowAlphaIconColor,
          }}
          src={shape.value}
          beforeInjection={(svg: SVGSVGElement) => {
            svg.setAttribute('fill', 'currentColor');
            svg.setAttribute('preserveAspectRatio', 'none');
          }}
        />
      );
    }

    const customImage = previewUrl || imageUrl;
    const image =
      bgStyleValue === 'image' && presetBgImage.index === presetBgImageIndex
        ? presetBgImage.image
        : bgStyleValue === 'custom'
          ? customImage
          : null;

    return image ? (
      <CustomBgImageWrap
        className="Absolute w100"
        style={{
          ...baseStyle,
          backgroundImage: `url(${image})`,
          backgroundSize: getCustomBgBackgroundSize(bgStyleValue, pageConfig.fillType),
        }}
      />
    ) : null;
  };

  const renderGrid = () => {
    const el = _.get($ref, 'current') ? $ref.current!.querySelector<HTMLElement>('.componentsWrap') : null;

    if (el) {
      const clientWidth = el.clientWidth - 10;
      const cols = 48;
      const colWidth = clientWidth / cols;
      return (
        <Fragment>
          {Array.from({ length: cols }).map((_, index) => {
            const stripeWidth = colWidth - 10;
            const offset = stripeWidth * index + 10 + index * 10;
            return (
              <div key={index} className="pageDragLine dragLine" style={{ width: stripeWidth, left: offset }}></div>
            );
          })}
        </Fragment>
      );
    } else {
      return null;
    }
  };

  return (
    <Fragment>
      {editable && (
        <Suspense fallback={null}>
          <WidgetList {...props} />
        </Suspense>
      )}
      {hasPageBg && !editable && renderPageBgImage()}
      <ContentWrap
        ref={$ref}
        className={cx(className, {
          componentsEmpty: (components as unknown as number) <= 0,
          Relative: (components as unknown as number) <= 0 && editable,
          adjustScreen,
        })}
        id="componentsWrap"
        style={{
          backgroundColor,
          '--title-color': bgIsDark ? 'var(--color-on-app-paper-80, var(--color-white))' : 'var(--color-text-primary)',
          '--icon-color': bgIsDark ? 'var(--color-on-app-paper-80, var(--color-white))' : 'var(--color-text-tertiary)',
          '--bg-color': bgIsDark ? 'var(--color-on-app-paper-30)' : 'var(--color-border-secondary)',
          '--auxiliaryLine-color': bgIsDark ? 'var(--color-on-app-paper-30)' : 'var(--color-overlay-ink-2)',
          '--widget-color': pageConfig.widgetBgColor,
          '--widget-title-color': widgetIsDark
            ? 'var(--color-on-app-paper-80, var(--color-white))'
            : 'var(--color-text-primary)',
          '--widget-icon-color': widgetIsDark
            ? 'var(--color-on-app-paper-80, var(--color-white))'
            : 'var(--color-text-tertiary)',
          '--widget-icon-hover-color': widgetIsDark ? 'var(--color-white)' : 'var(--color-primary)',
        }}
      >
        {hasPageBg && editable && renderPageBgImage()}
        {components.length > 0 ? (
          <div className="componentsWrap">
            <WidgetContent
              {...props}
              components={components}
              editingWidget={editingWidget}
              setWidget={setWidget}
              config={pageConfig}
              widgetIsDark={widgetIsDark}
            />
            {editable && renderGrid()}
          </div>
        ) : (
          emptyPlaceholder || (
            <div className="empty">
              <div className="addWidgetPic"></div>
              <p>{_l('从左侧添加组件，开始创建页面')}</p>
            </div>
          )
        )}
        {!_.isEmpty(editingWidget) && (
          <Suspense fallback={null}>
            <EditWidget
              mode="update"
              widget={editingWidget}
              onClose={() => setWidget({})}
              updateWidget={updateWidget}
              {...rest}
            />
          </Suspense>
        )}
      </ContentWrap>
    </Fragment>
  );
}

export default connect(
  (state: RootState) => ({
    components: state.customPage.components,
    apk: state.customPage.apk,
    imageUrl: state.customPage.imageUrl,
    previewUrl: state.customPage.previewUrl,
  }),
  dispatch => bindActionCreators({ updatePageInfo }, dispatch),
)(memo(WebLayout));
