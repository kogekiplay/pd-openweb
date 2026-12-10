import { Component, Fragment } from 'react';
import { Col, Row } from 'antd';
import type { Plot } from '@antv/g2plot';
import { TinyColor } from '@ctrl/tinycolor';
import cx from 'classnames';
import _ from 'lodash';
import { isChartDarkMode, resolveChartThemeTokens, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import { formatrChartValue, getChartColors, getStyleColor } from './common';
import loadG2Plot from './loadG2Plot';

interface ProgressChartProps {
  controlMinAndMax?: object;
  reportData: ApiPayload;
  direction?: ApiPayload;
  color: string;
  isThumbnail?: boolean;
  customPageConfig: ApiPayload;
  data: ApiPayload;
  yAxis: ApiPayload;
  mobileCount?: ApiPayload;
  layoutType?: ApiPayload;
  isMobile?: boolean;
}

const getControlMinAndMax = (map: ApiPayload) => {
  const data: Record<string, ApiPayload> = {};

  for (const item in map) {
    const targetValue = map[item].targetValue;
    data[item] = {
      min: 0,
      max: targetValue,
      center: targetValue / 2,
    };
  }

  return data;
};

function getProgressTheme({
  customPageConfig = {},
  isThumbnail,
}: {
  customPageConfig?: { pageStyleType?: string; widgetBgColor?: string } | undefined;
  isThumbnail?: boolean | undefined;
}) {
  const { pageStyleType, widgetBgColor } = customPageConfig;
  const isDark = isChartDarkMode({ pageStyleType, isThumbnail });
  return resolveChartThemeTokens({ isDark, widgetBgColor });
}

class ProgressChart extends Component<any, any> {
  declare g2plotComponent: InstanceType<Awaited<ReturnType<typeof loadG2Plot>>["Progress"]> | null;
  declare props: Readonly<ProgressChartProps> & Record<string, unknown>;
  declare isUnmounted: boolean;
  declare renderTimer: NodeJS.Timeout | null;
  declare chartEl: HTMLDivElement | null | undefined;
  declare ProgressChart: Pick<Plot<object>, 'render' | 'update' | 'destroy'> | null;

  constructor(props: ProgressChartProps) {
    super(props);
    this.state = {
      dropdownVisible: false,
      offset: {},
      match: null,
    };
    this.ProgressChart = null;
    this.g2plotComponent = null;
    this.isUnmounted = false;
    this.renderTimer = null;
  }
  private unsubscribeChartTheme?: () => void;

  override componentDidMount() {
    this.isUnmounted = false;
    this.unsubscribeChartTheme = subscribeChartThemeChange(() => {
      this.refreshChart();
      this.forceUpdate();
    });
    loadG2Plot().then(data => {
      if (this.isUnmounted) {
        return;
      }

      this.g2plotComponent = data;
      this.renderProgressChart(this.props);
    });
  }
  override componentWillUnmount() {
    this.unsubscribeChartTheme?.();
    this.isUnmounted = true;
    clearTimeout(this.renderTimer!);
    this.destroyProgressChart();
  }
  override componentDidUpdate(prevProps: ProgressChartProps) {
    const { displaySetup, style } = this.props.reportData;
    const { displaySetup: oldDisplaySetup, style: oldStyle } = prevProps.reportData;
    const shouldRecreate =
      displaySetup.showChartType !== oldDisplaySetup.showChartType ||
      style.columnCount !== oldStyle.columnCount ||
      this.props.direction !== prevProps.direction;
    const shouldUpdate =
      displaySetup.magnitudeUpdateFlag !== oldDisplaySetup.magnitudeUpdateFlag ||
      displaySetup.showNumber !== oldDisplaySetup.showNumber ||
      !_.isEqual(displaySetup.colorRules, oldDisplaySetup.colorRules) ||
      style.showValueType !== oldStyle.showValueType ||
      this.props.color !== prevProps.color ||
      this.props.isThumbnail !== prevProps.isThumbnail ||
      !_.isEqual(
        _.pick(this.props.customPageConfig, ['pageStyleType', 'widgetBgColor']),
        _.pick(prevProps.customPageConfig, ['pageStyleType', 'widgetBgColor']),
      );

    if (!this.g2plotComponent) {
      return;
    }

    if (shouldRecreate) {
      this.scheduleRenderProgressChart();
      return;
    }

    if (shouldUpdate) this.refreshChart();
  }
  private refreshChart = () => {
    if (!this.ProgressChart) return;
    const { ProgressChartConfig } = this.getComponentConfig(this.props);
    this.ProgressChart.update(ProgressChartConfig);
  };
  destroyProgressChart = () => {
    if (this.ProgressChart) {
      this.ProgressChart.destroy();
      this.ProgressChart = null;
    }
  };
  scheduleRenderProgressChart = () => {
    this.destroyProgressChart();
    clearTimeout(this.renderTimer!);
    this.renderTimer = setTimeout(() => {
      this.renderProgressChart(this.props);
    }, 0);
  };
  renderProgressChart(props: ProgressChartProps) {
    if (!this.chartEl || !this.g2plotComponent || this.isUnmounted) {
      return;
    }

    const { ProgressChartComponent, ProgressChartConfig } = this.getComponentConfig(props);
    this.destroyProgressChart();
    this.ProgressChart = new ProgressChartComponent(this.chartEl, ProgressChartConfig);
    this.ProgressChart!.render();
  }
  getComponentConfig(props: ProgressChartProps) {
    const { data, yAxis, controlMinAndMax, isThumbnail, reportData } = props;
    const chartTheme = getProgressTheme(props);
    const { yaxisList, displaySetup, style } = reportData;
    const { showChartType, showNumber, colorRules } = displaySetup;
    const showValueType = style.showValueType === 3 ? '13' : (style.showValueType ?? 1).toString();
    const { clientWidth } = this.chartEl!;
    const chartWrapper = document.querySelector(
      isThumbnail ? `.statisticsCard-${reportData.reportId} .chartWrapper` : '.ChartDialog .chart .flex',
    );
    const size = Math.min(clientWidth, chartWrapper?.clientHeight ?? clientWidth);
    const percentValue = data.value / (data.targetValue || 1);
    const rule = _.get(colorRules[0], 'dataBarRule') || {};

    const titleFormatter = () => {
      let values = [];

      if (showValueType.includes('1')) {
        values.push(formatrChartValue(data.value, false, yaxisList, null, false));
      }

      if (showValueType.includes('2')) {
        const { ydot } = yaxisList[0];
        values.push(`${(percentValue * 100).toFixed(ydot ? Number(ydot) : 2)}%`);
      }

      if (showValueType.includes('3')) {
        values.push(formatrChartValue(data.targetValue || 0, false, yaxisList, null, false));
      }

      return `${values.join(' / ')}`;
    };

    const titleCustomHtml = (container: { style: ApiPayload; setAttribute: (arg0: string, arg1: string) => void; removeAttribute: (arg0: string) => void }) => {
      const title = titleFormatter();

      container.style.pointerEvents = 'auto';

      if (title) {
        container.setAttribute('title', title);
      } else {
        container.removeAttribute('title');
      }

      return title;
    };

    const getColor = () => {
      if (_.isEmpty(rule)) {
        return props.color;
      } else {
        const controlId = yAxis.controlId;
        const color = getStyleColor({
          value: data.value,
          controlMinAndMax,
          rule,
          controlId,
        });
        return color || props.color;
      }
    };

    const color = getColor();
    const { Progress, RingProgress, Liquid } = this.g2plotComponent;

    if (showChartType === 2) {
      const baseConfig = {
        padding: [10, 10, 10, 10],
        width: size,
        height: size,
        autoFit: false,
        percent: percentValue,
        theme: chartTheme.plotTheme,
        color: [color || chartTheme.gridLineColor, color ? new TinyColor(color).setAlpha(0.3).toString() : chartTheme.gridLineColor],
        innerRadius: 0.9,
        radius: 1,
        statistic: {
          title: showNumber
            ? {
                offsetY: 10,
                style: {
                  color: chartTheme.textPrimary,
                  fontFamily: chartTheme.fontFamily,
                  fontWeight: 'bold',
                  fontSize: '20px',
                  textAlign: 'center',
                  whiteSpace: 'pre-wrap',
                },
                customHtml: titleCustomHtml,
              }
            : null,
          content: {
            offsetY: 5,
            style: {
              color: chartTheme.textSecondary,
              fontFamily: chartTheme.fontFamily,
              fontSize: '13px',
              fontWeight: 400,
            },
            formatter: () => yAxis.rename || yAxis.controlName,
          },
        },
      };
      return {
        ProgressChartComponent: RingProgress,
        ProgressChartConfig: baseConfig,
      };
    }

    if (showChartType === 3) {
      const baseConfig = {
        width: size,
        height: size,
        autoFit: false,
        percent: percentValue,
        outline: {
          border: 1,
          distance: 0,
          style: {
            stroke: color || chartTheme.gridLineColor,
          },
        },
        theme: {
          ...chartTheme.plotTheme,
          styleSheet: {
            ...chartTheme.plotTheme.styleSheet,
            brandColor: color || chartTheme.gridLineColor,
          },
        },
        wave: {
          length: 128,
        },
        statistic: {
          title: showNumber
            ? {
                offsetY: 10,
                style: {
                  color: chartTheme.textPrimary,
                  fontFamily: chartTheme.fontFamily,
                  fontWeight: 'bold',
                  fontSize: '20px',
                  textAlign: 'center',
                  textShadow: `0 0 4px ${chartTheme.surfaceColor}`,
                },
                customHtml: titleCustomHtml,
              }
            : null,
          content: {
            style: {
              color: chartTheme.textSecondary,
              fontFamily: chartTheme.fontFamily,
              fontSize: '13px',
              fontWeight: 400,
              textShadow: `0 0 4px ${chartTheme.surfaceColor}`,
            },
            formatter: () => yAxis.rename || yAxis.controlName,
          },
        },
      };
      return {
        ProgressChartComponent: Liquid,
        ProgressChartConfig: baseConfig,
      };
    }

    const baseConfig = {
      padding: [0, 0, 0, 0],
      barWidthRatio: 1,
      height: 18,
      width: '100%',
      autoFit: true,
      percent: percentValue,
      theme: chartTheme.plotTheme,
      color: [color || chartTheme.gridLineColor, color ? new TinyColor(color).setAlpha(0.3).toString() : chartTheme.gridLineColor],
    };

    return {
      ProgressChartComponent: Progress,
      ProgressChartConfig: baseConfig,
    };
  }
  renderProgress() {
    const { data, yAxis, reportData } = this.props;
    const { textPrimary, textSecondary, fontFamily } = getProgressTheme(this.props);
    const { yaxisList, displaySetup, style } = reportData;
    const { currentValueName = _l('实际'), targetValueName = _l('目标') } = style;
    const { ydot } = yaxisList[0];

    return (
      <Fragment>
        <div className="Font13" style={{ color: textSecondary, fontFamily }}>
          {yAxis.rename || yAxis.controlName}
        </div>
        <div className="flexRow alignItemsCenter mTop7 mBottom7 printStatisticSign">
          <div className="flex overflowHidden" style={{ borderRadius: 2 }} ref={el => { this.chartEl = el; }} />
          <div
            className="Font20 ellipsis mLeft12 bold"
            style={{ lineHeight: '18px', color: textPrimary, fontFamily }}
          >{`${((data.value / (data.targetValue || 1)) * 100).toFixed(ydot ? Number(ydot) : 2)}%`}</div>
        </div>
        <div className="Font13" style={{ color: textPrimary, fontFamily }}>
          {displaySetup.showNumber &&
            `${currentValueName}: ${formatrChartValue(data.value || 0, false, yaxisList, '', false)}`}
          {displaySetup.showNumber && displaySetup.showDimension && ' | '}
          {displaySetup.showDimension &&
            `${targetValueName}: ${formatrChartValue(data.targetValue || 0, false, yaxisList, '', false)}`}
        </div>
      </Fragment>
    );
  }
  renderRingProgress() {
    return (
      <Fragment>
        <div className="alignItemsCenter justifyContentCenter flexRow" ref={el => { this.chartEl = el; }} />
      </Fragment>
    );
  }
  override render() {
    const { mobileCount = 1, layoutType, reportData, isMobile } = this.props;
    const { displaySetup, style } = reportData;
    const { showChartType } = displaySetup;
    const { columnCount = 1 } = style;
    const count = isMobile || layoutType === 'mobile' ? mobileCount : columnCount;
    const span = Math.ceil(24 / count);
    const isRingChart = [2, 3].includes(showChartType);
    return (
      <Col span={span} className={cx(isRingChart ? 'mBottom10' : 'mBottom24')}>
        {isRingChart ? this.renderRingProgress() : this.renderProgress()}
      </Col>
    );
  }
}

export default (props: { themeColor: string; projectId: string; customPageConfig: ApiPayload; reportData: ApiPayload }) => {
  const { themeColor, projectId, customPageConfig = {}, reportData } = props;
  const { chartColor, chartColorIndex = 1 } = customPageConfig;
  const { map, yaxisList, config } = reportData;
  const { targetList } = config;
  const styleConfig = reportData.style || {};
  const style =
    chartColor && chartColorIndex >= (styleConfig.chartColorIndex || 0)
      ? { ...styleConfig, ...chartColor }
      : styleConfig;
  const color = getChartColors(style, themeColor, projectId);
  const controlMinAndMax = getControlMinAndMax(map);
  return (
    <div
      className={cx('flex chartWrapper alignItemsCenter justifyContentCenter flexRow', {
        overflowHidden: yaxisList.length === 1,
      })}
      style={style.allowScroll ? { overflowY: 'scroll', alignItems: 'flex-start' } : (null as unknown as React.CSSProperties)}
    >
      <Row gutter={[8, 0]} className="w100">
        {yaxisList.map((data: { controlId: string }, index: number) => (
          <ProgressChart
            key={data.controlId}
            {...props}
            color={map[data.controlId] ? color[index % color.length] : null}
            data={map[data.controlId] || { value: 0, targetValue: targetList[index] ? targetList[index].value : 0 }}
            controlMinAndMax={controlMinAndMax}
            yAxis={data}
          />
        ))}
      </Row>
    </div>
  );
};
