import { Fragment, useState } from 'react';
import { ReactSVG } from 'react-svg';
import { generate } from '@ant-design/colors';
import { Popover, Tabs } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import BgPickerCustom from 'statistics/components/ChartStyle/components/BgPicker/Custom';
import BgPickerImage, { images as presetBgImages } from 'statistics/components/ChartStyle/components/BgPicker/Image';
import { isLightColor } from 'src/utils/control';
import { APP_NAV_DARK, APP_NAV_GRAY, APP_NAV_WHITE } from 'src/utils/domain/app/color';
import { replaceColor } from '../../util';
import { bgImages } from './bgImages';
import { getPageBgStyleValue } from './bgStyle';
import { defaultTitleStyles } from './util';

export { bgImages };

const PickerWrap = styled.div`
  width: 485px;
  .ant-tabs {
    .ant-tabs-nav {
      margin: 0 !important;
    }
    .ant-tabs-tab-active {
      font-weight: bold;
    }
    .ant-tabs-tab-btn {
      color: var(--color-text-secondary);
    }
    .ant-tabs-tab {
      padding: 9px 0;
    }
    .ant-tabs-nav-list {
      padding: 0 15px;
    }
    .ant-tabs-tabpane,
    .ant-tabs-panel {
      padding: 10px;
    }
  }
`;

const ShapeGrid = styled.div`
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  margin-bottom: -10px;
  .shapeItem {
    width: 148px;
    height: 82px;
    margin: 0 0 10px 0;
    border-radius: var(--radius-sm);
    overflow: hidden;
    position: relative;
    border: 1px solid transparent;
    &.active {
      border-color: var(--color-primary);
    }
  }
`;

const ClearWrap = styled.div`
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  background-color: var(--color-background-primary);
  position: relative;
  &:hover {
    border-color: var(--color-text-disabled);
  }
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 1px;
    background-color: var(--color-error);
    transform: rotateZ(-45deg) scale(1.35);
  }
`;

export default (props: any) => {
  const { themeColors, appPkg, config, imageUrl, previewUrl, handleChangeConfig, handleChangeImage } = props;
  const {
    chartColorIndex = 1,
    pivoTableColorIndex = 1,
    numberChartColorIndex = 1,
    pageStyleType = 'light',
    pageBgImage,
    bgImageIndex,
    titleStyles = defaultTitleStyles,
  } = config;
  const pageConfig = replaceColor(config, appPkg.iconColor);
  const backgroundColor =
    appPkg.pcNaviStyle === 1 ? pageConfig.darkenPageBgColor || pageConfig.pageBgColor : pageConfig.pageBgColor;
  const bgStyleValue = getPageBgStyleValue(config);
  const [activeTab, setActiveTab] = useState<string>(bgStyleValue || 'image');
  const shapeColor = backgroundColor === appPkg.iconColor ? appPkg.lightColor : appPkg.iconColor;
  const effectivePreviewUrl = previewUrl || imageUrl;

  const lightColors = [
    _.find(themeColors, { value: 'lightColor' }),
    {
      color: APP_NAV_WHITE,
      value: APP_NAV_WHITE,
      title: _l('白色'),
    },
    {
      color: APP_NAV_GRAY,
      value: APP_NAV_GRAY,
      title: _l('灰色'),
    },
  ];
  const darkColors = [
    {
      color: generate(appPkg.iconColor)[9],
      value: 'iconColor10',
      title: _l('主题深色'),
      className: 'themeColorWrap',
    },
    {
      color: APP_NAV_DARK,
      value: APP_NAV_DARK,
      title: _l('黑色'),
    },
  ];

  const appColor = {
    color: appPkg.iconColor,
    value: 'iconColor',
    title: _l('主题色'),
  };

  if (isLightColor(appPkg.iconColor)) {
    lightColors.push(appColor);
  } else {
    darkColors.push(appColor);
  }

  const colors = pageStyleType === 'light' ? lightColors : darkColors;

  const handleChangeColor = (pageBgColor: any, data: Record<string, unknown> & { lightPageBgColor?: string; darkPageBgColor?: string } = {}) => {
    if (_.find(themeColors, { value: pageBgColor }) && !config.chartColor) {
      handleChangeConfig({
        pageBgColor,
        chartColor: {
          colorGroupId: 'adaptThemeColor',
          colorGroupIndex: undefined,
          colorType: 1,
        },
        chartColorIndex: chartColorIndex + 1,
        ...data,
      });
    } else {
      if (window.themeMode === 'light') {
        data.lightPageBgColor = pageBgColor;
      }

      if (window.themeMode === 'dark') {
        data.darkPageBgColor = pageBgColor;
      }

      handleChangeConfig({
        pageBgColor,
        ...data,
      });
    }
  };

  return (
    <Fragment>
      {!window.themeModeVisible && (
        <Fragment>
          <div className="textPrimary Font14 bold mBottom10">{_l('风格')}</div>
          <div className="typeSelect flexRow valignWrapper w100 mBottom20">
            <div
              className={cx('flex centerAlign pointer textSecondary', { active: pageStyleType === 'light' })}
              onClick={() => {
                handleChangeColor(lightColors[0].value, {
                  pageStyleType: 'light',
                  pivoTableColor: lightColors[0].value,
                  pivoTableColorIndex: pivoTableColorIndex + 1,
                  numberChartColor: 'iconColor',
                  numberChartColorIndex: numberChartColorIndex + 1,
                  titleStyles: {
                    ...titleStyles,
                    color: 'var(--color-text-primary)',
                    index: Date.now(),
                  },
                });
              }}
            >
              <Icon className="Font15" icon="light_mode" />
              <span className="mLeft5">{_l('浅色')}</span>
            </div>
            <div
              className={cx('flex centerAlign pointer textSecondary', { active: pageStyleType === 'dark' })}
              onClick={() => {
                handleChangeColor(darkColors![0]!.value, {
                  pageStyleType: 'dark',
                  pivoTableColor: 'iconColor',
                  pivoTableColorIndex: pivoTableColorIndex + 1,
                  numberChartColor: lightColors[0].value,
                  numberChartColorIndex: numberChartColorIndex + 1,
                  titleStyles: {
                    ...titleStyles,
                    color: APP_NAV_WHITE,
                    isInitial: true,
                    index: Date.now(),
                  },
                });
              }}
            >
              <Icon className="Font15" icon="dark_mode" />
              <span className="mLeft5">{_l('深色')}</span>
            </div>
          </div>
        </Fragment>
      )}
      <div className="textPrimary Font14 bold mBottom10">{_l('背景')}</div>
      <div className="flexRow alignItemsCenter">
        <div className="flex flexRow alignItemsCenter">
          <div className="textSecondary Font13 bold mRight10">{_l('颜色')}</div>
          <div className="flexRow alignItemsCenter pageBgColors">
            {colors.map(data =>
              data.title ? (
                <Tooltip key={data.value || data.color} title={data.title} placement="bottom">
                  <div
                    className={cx('colorWrap', data.className, { active: data.value === config.pageBgColor })}
                    style={{ backgroundColor: data.color }}
                    onClick={() => handleChangeColor(data.value)}
                  ></div>
                </Tooltip>
              ) : (
                <div
                  key={data}
                  className={cx('colorWrap', data.className, { active: data === config.pageBgColor })}
                  style={{ backgroundColor: data }}
                  onClick={() => handleChangeColor(data)}
                ></div>
              ),
            )}
          </div>
        </div>
        <div className="flex flexRow alignItemsCenter">
          <div className="textSecondary Font13 bold mRight10">{_l('图形')}</div>
          <div className="flexRow alignItemsCenter">
            <Popover
              trigger="click"
              placement="bottomRight"
              destroyOnHidden={false}
              styles={{ container: { padding: 0 } }}
              content={
                <PickerWrap>
                  <Tabs
                    activeKey={activeTab}
                    onChange={key => setActiveTab(key)}
                    items={[
                      {
                        key: 'image',
                        label: _l('图片'),
                        children: (
                          <BgPickerImage
                            value="image"
                            config={config}
                            onChange={data => handleChangeConfig(data)}
                          />
                        ),
                      },
                      {
                        key: 'shape',
                        label: _l('图形'),
                        children: (
                          <ShapeGrid>
                            {bgImages.map(item => (
                              <div
                                key={item.name}
                                className={cx('shapeItem pointer', {
                                  active: bgStyleValue === 'shape' && pageBgImage === item.name,
                                })}
                                style={{ backgroundColor }}
                                onClick={() => {
                                  handleChangeConfig({ bgStyleValue: 'shape', pageBgImage: item.name });
                                }}
                              >
                                <ReactSVG
                                  // 颜色放在 wrapper 的 style 上、注入产物里只写 currentColor：
                                  // react-svg 19 的注入 effect 依赖里没有 beforeInjection，
                                  // 只有 src 变了才重注入，而这里调色时 src（item.value）不变，
                                  // 把真值写进回调会让颜色冻结在首次注入时。同 SvgIcon.tsx。
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    color: shapeColor,
                                  }}
                                  src={item.value}
                                  beforeInjection={svg => {
                                    svg.setAttribute('fill', 'currentColor');
                                  }}
                                />
                              </div>
                            ))}
                          </ShapeGrid>
                        ),
                      },
                      {
                        key: 'custom',
                        label: _l('自定义'),
                        children: (
                          <BgPickerCustom
                            value="custom"
                            config={config}
                            displaySetup={{ imageUrl, previewUrl }}
                            handleChangeDisplaySetup={data => {
                              if (typeof handleChangeImage === 'function') {
                                handleChangeImage(data);
                              }
                            }}
                            onChange={data => handleChangeConfig(data)}
                          />
                        ),
                      },
                    ]}
                    tabBarExtraContent={
                      <Tooltip title={_l('清空')} placement="bottom">
                        <ClearWrap
                          className="pointer mRight15"
                          onClick={() => {
                            handleChangeConfig({ bgStyleValue: '', pageBgImage: undefined });
                          }}
                        />
                      </Tooltip>
                    }
                  />
                </PickerWrap>
              }
            >
              {bgStyleValue === 'shape' && pageBgImage ? (
                <div
                  className="colorWrap overflowHidden"
                  style={{
                    width: 50,
                    backgroundColor,
                  }}
                >
                  <ReactSVG
                    // 同上：真值放 wrapper，注入产物只写引用
                    style={{
                      width: '100%',
                      height: '100%',
                      color: shapeColor,
                    }}
                    src={_.get(_.find(bgImages, { name: pageBgImage }), 'value')!}
                    beforeInjection={svg => {
                      svg.setAttribute('fill', 'currentColor');
                    }}
                  />
                </div>
              ) : bgStyleValue === 'image' && bgImageIndex ? (
                <div
                  className="colorWrap overflowHidden"
                  style={{
                    width: 50,
                    backgroundImage: `url(${presetBgImages(`./${bgImageIndex}.jpg`)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
              ) : bgStyleValue === 'custom' && effectivePreviewUrl ? (
                <div
                  className="colorWrap overflowHidden"
                  style={{
                    width: 50,
                    backgroundImage: `url(${effectivePreviewUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
              ) : (
                <div className="colorWrap" style={{ width: 50 }}>
                  <Icon icon="add" className="Font20 textSecondary hoverColorPrimary" />
                </div>
              )}
            </Popover>
            {Boolean(
              (bgStyleValue === 'shape' && pageBgImage) ||
                (bgStyleValue === 'image' && bgImageIndex) ||
                (bgStyleValue === 'custom' && effectivePreviewUrl),
            ) && (
              <Icon
                icon="trash"
                className="pointer textTertiary Font20"
                onClick={() => {
                  handleChangeConfig({ bgStyleValue: '', pageBgImage: undefined });
                }}
              />
            )}
          </div>
        </div>
      </div>
    </Fragment>
  );
};
