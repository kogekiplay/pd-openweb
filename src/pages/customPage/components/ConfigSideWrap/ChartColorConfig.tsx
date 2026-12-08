import { Fragment, useState } from 'react';
import type { CustomPageChartColor, CustomPageConfig } from '../../configTypes';
import type { CSSProperties } from 'react';
import { Input, Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { ColorPicker, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getPorjectChartColors } from 'statistics/Charts/common';
import BaseColor from 'statistics/components/ChartStyle/components/Color/BaseColor';
import { replaceColor } from 'src/pages/customPage/util';
import { APP_NAV_DARK, APP_NAV_GRAY, APP_NAV_WHITE } from 'src/utils/domain/app/color';
import { defaultTitleStyles, replaceTitleColor } from './util';

const TemplateTitleWrap = styled.div`
  flex: 2;
  border-radius: var(--radius-sm);
  padding: 0 5px;
  height: 32px;
  display: flex;
  align-items: center;
`;

const titleStyles = [
  {
    value: 0,
    name: _l('无'),
  },
  {
    value: 1,
    name: _l('主题色'),
  },
  {
    value: 2,
    name: _l('主题和背景色渐变'),
  },
  {
    value: 3,
    name: _l('线条'),
  },
];

interface ThemeColor {
  color?: string | undefined;
  value: string;
  title?: string | undefined;
  className?: string | undefined;
}
type TitleStyles = NonNullable<CustomPageConfig['titleStyles']>;

export default (props: {
  appPkg: { iconColor?: string | undefined; projectId?: string | undefined };
  themeColors: ThemeColor[];
  config: CustomPageConfig;
  handleChangeConfig(change: Partial<CustomPageConfig>): void;
}) => {
  const [selectChartColorVisible, setSelectChartColorVisible] = useState(false);
  const { appPkg, themeColors, config, handleChangeConfig } = props;
  const { chartColor, pageStyleType = 'light' } = config;
  const { iconColor } = appPkg;
  const { pageBgColor } = replaceColor(config, iconColor);

  const handleChangeColor = (numberChartColor: string | ThemeColor) => {
    const { numberChartColorIndex = 1 } = config;
    handleChangeConfig({
      numberChartColor: numberChartColor as string,
      numberChartColorIndex: numberChartColorIndex + 1,
    });
  };

  const getColorConfig = (): { name: string | undefined; showColors: string[] } => {
    const { colorType, colorGroupId, customColors, personColor } = chartColor || {};
    const chartColors = getPorjectChartColors(appPkg.projectId!);
    const defaultConfig = { name: _l('未配置'), showColors: [] };
    const defaultScheme = chartColors[0];

    if (!config.chartColor) {
      return defaultConfig;
    }

    if (colorType === 2) {
      return {
        name: _l('自定义颜色'),
        showColors: customColors!,
      };
    } else if (colorGroupId && colorGroupId.includes('personColor')) {
      return {
        name: personColor!.name,
        showColors: personColor!.colors!,
      };
    } else if (colorGroupId === 'adaptThemeColor') {
      if (!defaultScheme) return defaultConfig;
      const adaptThemeColors = chartColors.filter(item => (item.themeColors || []).includes(iconColor!));

      if (adaptThemeColors.length) {
        return {
          name: _l('适应主题'),
          showColors: adaptThemeColors[0]!.colors,
        };
      } else {
        return {
          name: defaultScheme.name,
          showColors: defaultScheme.colors,
        };
      }
    } else {
      const data = _.find(chartColors, { id: colorGroupId as string | undefined }) || defaultScheme;
      if (!data) return defaultConfig;
      return {
        name: data.name,
        showColors: data.colors,
      };
    }
  };

  const renderPivoTableColorConfig = () => {
    const lightColors = [
      _.find(themeColors, { value: 'lightColor' })!,
      {
        color: APP_NAV_GRAY,
        value: APP_NAV_GRAY,
        title: _l('灰色'),
      },
    ];
    const darkColors = [
      {
        ..._.find(themeColors, { value: 'iconColor' })!,
        title: _l('主题色'),
      },
      {
        color: APP_NAV_DARK,
        value: APP_NAV_DARK,
        title: _l('黑色'),
      },
    ];
    const colors = pageStyleType === 'light' ? lightColors : darkColors;

    const handleChangeColor = (pivoTableColor: string | ThemeColor) => {
      const { pivoTableColorIndex = 1 } = config;
      handleChangeConfig({
        pivoTableColor: pivoTableColor as string,
        pivoTableColorIndex: pivoTableColorIndex + 1,
      });
    };

    return (
      <div className="flexRow alignItemsCenter">
        <div className="textSecondary Font13 bold mRight10 label">{_l('透视表颜色')}</div>
        <div className="flexRow alignItemsCenter flex">
          {colors.map((data, index) =>
            data.title ? (
              <Tooltip key={index} title={data.title} placement="bottom">
                <div
                  className={cx('colorWrap', data.className, { active: data.value === config.pivoTableColor })}
                  style={{ backgroundColor: data.color }}
                  onClick={() => handleChangeColor(data.value)}
                ></div>
              </Tooltip>
            ) : (
              <div
                key={index}
                className={cx('colorWrap', data.className, { active: (data as unknown) === config.pivoTableColor })}
                style={{ backgroundColor: data as unknown as CSSProperties['backgroundColor'] }}
                onClick={() => handleChangeColor(data)}
              ></div>
            ),
          )}
          {/*
          <div className="colorSpacingLine mLeft0" />
          <Tooltip title={_l('使用图表颜色')} placement="bottom">
            <div
              className={cx('defaultColor', { active: !config.pivoTableColor })}
              onClick={() => {
                const checked = !!config.pivoTableColor;
                if (checked) {
                  handleChangeColor('');
                }
              }}
            >
            </div>
          </Tooltip>
          */}
        </div>
      </div>
    );
  };

  const renderNumberColorConfig = () => {
    const lightColors = [
      _.find(themeColors, { value: 'lightColor' })!,
      {
        color: APP_NAV_WHITE,
        value: APP_NAV_WHITE,
        title: _l('白色'),
      },
    ];
    const darkColors = [
      _.find(themeColors, { value: 'iconColor' })!,
      {
        color: APP_NAV_DARK,
        value: APP_NAV_DARK,
        title: _l('黑色'),
      },
    ];
    const colors = pageStyleType === 'light' ? darkColors : lightColors;
    return (
      <div className="flexRow alignItemsCenter mBottom15">
        <div className="textSecondary Font13 bold mRight10 label">{_l('数值颜色')}</div>
        <div className="flexRow alignItemsCenter flex">
          {colors.map((data, index) =>
            data.title ? (
              <Tooltip key={index} title={data.title} placement="bottom">
                <div
                  className={cx('colorWrap', data.className, { active: data.value === config.numberChartColor })}
                  style={{ backgroundColor: data.color }}
                  onClick={() => handleChangeColor(data.value)}
                ></div>
              </Tooltip>
            ) : (
              <div
                key={index}
                className={cx('colorWrap', data.className, { active: data.value === config.numberChartColor })}
                style={{ backgroundColor: data as unknown as CSSProperties['backgroundColor'] }}
                onClick={() => handleChangeColor(data)}
              ></div>
            ),
          )}
          {/*
        <div className="colorSpacingLine mLeft0" />
        <Tooltip title={_l('使用图表颜色')} placement="bottom">
          <div
            className={cx('defaultColor', { active: !config.numberChartColor })}
            onClick={() => {
              const checked = !!config.numberChartColor;
              if (checked) {
                handleChangeColor('');
              }
            }}
          >
          </div>
        </Tooltip>
        */}
        </div>
      </div>
    );
  };

  const renderTitleStylesConfig = () => {
    const { titleStyles = defaultTitleStyles } = config;
    const { color } = replaceTitleColor(titleStyles, iconColor);

    const handleChange = (data: Partial<TitleStyles>) => {
      handleChangeConfig({
        titleStyles: {
          ...titleStyles,
          ...data,
          isInitial: false,
          index: Date.now(),
        },
      });
    };

    return (
      <div className="flexRow alignItemsCenter mBottom15">
        <div className="textSecondary Font13 bold mRight10 label">{_l('标题样式')}</div>
        <div className="flexRow alignItemsCenter flex">
          <ColorPicker
            isPopupBody={true}
            sysColor={true}
            themeColor={iconColor}
            value={color}
            onChange={(value: string) => {
              const data = { color: value };
              handleChange(data);
            }}
          >
            <div className="colorWrap" style={{ backgroundColor: color }}></div>
          </ColorPicker>
          <Input
            className="pageInput countInput mRight10"
            style={{ width: 100 }}
            value={`${titleStyles.fontSize || 15} px`}
            readOnly={true}
            suffix={
              <div className="flexColumn">
                <Icon
                  icon="expand_less"
                  className={cx('Font20 pointer mBottom2', titleStyles.fontSize === 32 ? 'disabled' : 'textTertiary')}
                  onClick={() => {
                    let value = Number(titleStyles.fontSize) + 1;
                    handleChange({
                      fontSize: titleStyles.fontSize === 32 ? 32 : value,
                    });
                  }}
                />
                <Icon
                  icon="expand_more"
                  className={cx('Font20 pointer mBottom2', titleStyles.fontSize === 13 ? 'disabled' : 'textTertiary')}
                  onClick={() => {
                    let value = Number(titleStyles.fontSize) - 1;
                    handleChange({
                      fontSize: titleStyles.fontSize === 13 ? 13 : value,
                    });
                  }}
                />
              </div>
            }
          />
          <div
            className="colorWrap"
            onClick={() => {
              handleChange({
                fontBold: !titleStyles.fontBold,
              });
            }}
          >
            <Icon icon="format_bold" className={cx('Font20 mTop2', { colorPrimary: titleStyles.fontBold })} />
          </div>
          <div
            className="colorWrap"
            onClick={() => {
              handleChange({
                fontItalic: !titleStyles.fontItalic,
              });
            }}
          >
            <Icon icon="format_italic" className={cx('Font20 mTop2', { colorPrimary: titleStyles.fontItalic })} />
          </div>
          <div className="typeSelect flexRow valignWrapper">
            <div
              className={cx('centerAlign pointer textSecondary pLeft10 pRight10', {
                active: titleStyles.textAlign === 'left',
              })}
              onClick={() => {
                handleChange({
                  textAlign: 'left',
                });
              }}
            >
              <Icon icon="format_align_left" className="Font18" />
            </div>
            <div
              className={cx('centerAlign pointer textSecondary pLeft10 pRight10', {
                active: titleStyles.textAlign === 'center',
              })}
              onClick={() => {
                handleChange({
                  textAlign: 'center',
                });
              }}
            >
              <Icon icon="format_align_center" className="Font18" />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const { name, showColors } = getColorConfig();

  const getBgColor = (titleStyle: number) => {
    const value = _.isNumber(titleStyle) ? titleStyle : config.titleStyle || 0;

    if (value === 0 || value === 3) {
      return {
        color: 'var(--color-text-primary)',
        border: '1px solid var(--color-text-disabled)',
      };
    }

    if (value === 1) {
      return {
        color: 'var(--color-white)',
        backgroundColor: iconColor,
      };
    }

    if (value === 2) {
      return {
        color: 'var(--color-white)',
        background: `linear-gradient(to right, ${iconColor}, ${pageBgColor})`,
      };
    }
    return undefined;
  };

  return (
    <Fragment>
      <div className="textPrimary Font14 bold mBottom10">{_l('全局颜色')}</div>
      <div className="textTertiary Font13 mBottom10">
        {_l('为所有图表设置统一颜色，全局颜色将覆盖图表本色的颜色配置。')}
      </div>
      <div className="flexRow alignItemsCenter mBottom15">
        <div className="textSecondary Font13 bold mRight10 label">{_l('图表配色')}</div>
        <div className="flexRow alignItemsCenter flex">
          <div
            className="selectChartColor flexRow alignItemsCenter pointer flex"
            onClick={() => setSelectChartColorVisible(true)}
          >
            <div className="flexRow alignItemsCenter flex">
              {showColors.map((color, index: number) => (
                <div key={index} style={{ background: color }} className="colorBlock" />
              ))}
              <div className="colorName ellipsis">{name}</div>
            </div>
            <Icon icon="arrow-down-border" className="textTertiary Font18" />
          </div>
          {/*
        <div className="colorSpacingLine" />
        <Tooltip title={_l('使用图表颜色')} placement="bottom">
          <div
            className={cx('defaultColor', { active: !config.chartColor })}
            onClick={() => {
              const checked = !!config.chartColor;
              if (checked) {
                handleChangeConfig({ chartColor: '' });
              }
            }}
          >
          </div>
        </Tooltip>
        */}
        </div>
      </div>
      <div className="flexRow alignItemsCenter mBottom15">
        <div className="textSecondary Font13 bold mRight10 label">{_l('标题栏样式')}</div>
        <div className="flexRow alignItemsCenter flex">
          <Select
            className="pageSelect selectTitleSelect w100"
            value={config.titleStyle || 0}
            suffixIcon={<Icon icon="expand_more" className="textTertiary Font20" />}
            onChange={value => {
              handleChangeConfig({
                titleStyle: value,
              });
            }}
          >
            {titleStyles.map((data, index) => (
              <Select.Option key={index} className="selectTitleOptionWrapper" value={data.value}>
                <div className="flexRow alignItemsCenter">
                  <TemplateTitleWrap className="Relative" style={getBgColor(data.value)}>
                    {_l('标题')}
                    {data.value === 3 && (
                      <div
                        className="Absolute"
                        style={{
                          width: '96%',
                          bottom: 0,
                          borderBottom: `2px solid transparent`,
                          borderImage: `linear-gradient(to right, ${iconColor}, ${pageBgColor}) 1`,
                        }}
                      />
                    )}
                  </TemplateTitleWrap>
                  <div className="flex TxtRight pRight5">{data.name}</div>
                </div>
              </Select.Option>
            ))}
          </Select>
        </div>
      </div>
      {renderTitleStylesConfig()}
      {renderNumberColorConfig()}
      {renderPivoTableColorConfig()}
      <BaseColor
        visible={selectChartColorVisible}
        projectId={appPkg.projectId}
        currentReport={{
          style: chartColor,
        }}
        onChange={(data: { style: CustomPageChartColor }) => {
          const { chartColorIndex = 1 } = config;
          handleChangeConfig({
            chartColor: data.style,
            chartColorIndex: chartColorIndex + 1,
          });
          setSelectChartColorVisible(false);
        }}
        onCancel={() => setSelectChartColorVisible(false)}
      />
    </Fragment>
  );
};
