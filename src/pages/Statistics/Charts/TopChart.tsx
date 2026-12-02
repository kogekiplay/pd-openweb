import { Component, Fragment, type MouseEvent } from 'react';
import { shallowEqual } from 'react-redux';
import { Dropdown, Menu } from 'antd';
import { TinyColor } from '@ctrl/tinycolor';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, ScrollView, UserCard } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { isChartDarkMode, resolveChartThemeTokens, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import copper_crown from 'statistics/assets/topChart/copper_crown.png';
import copper_medal from 'statistics/assets/topChart/copper_medal.png';
import gold_crown from 'statistics/assets/topChart/gold_crown.png';
import gold_medal from 'statistics/assets/topChart/gold_medal.png';
import one from 'statistics/assets/topChart/one.png';
import silver_crown from 'statistics/assets/topChart/silver_crown.png';
import silver_medal from 'statistics/assets/topChart/silver_medal.png';
import there from 'statistics/assets/topChart/there.png';
import two from 'statistics/assets/topChart/two.png';
import { isFormatNumber } from 'statistics/common/controlUtils';
import { formatSummaryName } from 'statistics/common/reportDataUtils';
import { formatrChartValue, formatYaxisList, getChartColors } from './common';

interface TopChartValue {
  x?: string | number | null;
  originalX?: string | number | null;
  v?: string | number | null;
}

interface TopChartMapItem {
  c_id: string;
  value?: TopChartValue[];
}

interface TopChartRow {
  name: string | number | null;
  originalX: string | number | null;
  [key: string]: unknown;
}

interface TopChartYaxis {
  controlId: string;
  rename?: string;
  controlName?: string;
  [key: string]: unknown;
}

interface TopChartXaxis {
  cid?: string;
  controlId?: string;
  controlName?: string;
  controlType?: number;
  displayMode?: string;
  rename?: string;
  [key: string]: unknown;
}

interface TopChartStyle {
  autoLinkageChartObjectIds?: string[];
  chartColorIndex?: number;
  topStyle?: string;
  valueProgressVisible?: boolean;
  [key: string]: unknown;
}

interface TopChartSummary {
  name?: string;
  type?: number;
  sum?: number;
  [key: string]: unknown;
}

interface TopChartReportData {
  map: TopChartMapItem[];
  yaxisList: TopChartYaxis[];
  sorts?: Array<Record<string, unknown>>;
  xaxes: TopChartXaxis;
  appId?: string;
  reportId?: string;
  name?: string;
  reportType?: number;
  style: TopChartStyle;
  summary?: TopChartSummary;
  displaySetup: {
    showRowList?: boolean;
    showTotal?: boolean;
  };
}

interface LinkageFilter {
  controlId?: string | undefined;
  values: unknown[];
  controlName?: string | undefined;
  controlValue?: string | number | null | undefined;
  type?: number | undefined;
  control?: TopChartXaxis | undefined;
}

interface LinkageMatch {
  sheetId?: string | undefined;
  reportId?: string | undefined;
  reportName?: string | undefined;
  reportType?: number | undefined;
  value?: unknown;
  filters: LinkageFilter[];
  onlyChartIds?: string[] | undefined;
}

interface TopChartRequest {
  isPersonal: boolean;
  match: Record<string, unknown> | null;
}

interface TopChartProps {
  reportData: TopChartReportData;
  isMobile?: boolean;
  isThumbnail?: boolean;
  isViewOriginalData?: boolean;
  isLinkageData?: boolean;
  sourceType?: number;
  themeColor?: string;
  projectId?: string;
  linkageMatch?: LinkageMatch | null;
  customPageConfig?: {
    chartColor?: Record<string, unknown>;
    chartColorIndex?: number;
    pageStyleType?: string;
    widgetBgColor?: string;
  };
  onOpenChartDialog: (data: TopChartRequest) => void;
  requestOriginalData: (data: TopChartRequest) => void;
  onUpdateLinkageFiltersGroup: (data: LinkageMatch | null) => void;
}

interface TopChartState {
  originalCount: string | number;
  count: string | number;
  dropdownVisible: boolean;
  offset: { x?: number; y?: number };
  match: Record<string, unknown> | null;
  linkageMatch: LinkageMatch | null;
  newYaxisList: TopChartYaxis[];
}

const formatTopChartData = (map: TopChartMapItem[]): TopChartRow[] => {
  if (!Array.isArray(map) || !map.length) return [];
  const data = map[0]?.value || [];
  const result: TopChartRow[] = [];

  const getValues = (index: number) => {
    const obj: Record<string, unknown> = {};
    map.forEach(item => {
      const value = item.value?.[index];
      if (value !== undefined) {
        obj[item.c_id] = value.v;
      }
    });
    return obj;
  };

  for (let i = 0; i < data.length; i++) {
    const { x, originalX } = data[i] || {};
    result.push({
      name: x ?? null,
      originalX: originalX ?? null,
      ...getValues(i),
    });
  }

  return result;
};

const getProgressControlId = (sorts: Array<Record<string, unknown>> | undefined, yaxisList: TopChartYaxis[]) => {
  const sortId = _.findKey(sorts?.[0] || {});

  return yaxisList.some(item => item.controlId === sortId) ? sortId : yaxisList[0]?.controlId;
};

const getProgressWidth = (value: unknown, maxValue: number) => {
  const numericValue = Number(value);
  const numericMaxValue = Number(maxValue);

  if (!Number.isFinite(numericValue) || !Number.isFinite(numericMaxValue) || numericMaxValue <= 0) {
    return 0;
  }

  return Math.min(Math.max((numericValue / numericMaxValue) * 100, 0), 100);
};

type ChartTheme = ReturnType<typeof resolveChartThemeTokens>;

const TopChartContent = styled.div<{ $chartTheme: ChartTheme; yaxisListLength: number }>`
  .item {
    padding: 6px var(--space-3) 6px 0;
    border-radius: var(--radius-sm);
  }
  .itemHeader,
  .item .index {
    color: ${props => props.$chartTheme.textSecondary};
  }
  .index {
    width: 50px;
  }
  &.isMobile .index {
    width: 30px;
    margin-right: 5px;
  }
  .value {
    margin-left: 5px;
    text-align: right;
  }
  .valueProgressWrap {
    flex: ${props => (props.yaxisListLength === 1 ? 2 : 1)};
    height: 12px;
    background-color: ${props => props.$chartTheme.subtleBackground};
    border-radius: var(--radius-sm);
    overflow: hidden;
    .progress {
      width: 0;
      height: 100%;
    }
  }
  .yaxisList {
    flex: 1;
  }
  &.isMobile .yaxisList {
    flex: 2;
  }
  .item:hover {
    background-color: ${props => props.$chartTheme.hoverBackground};
  }
  .top {
    width: 20px;
    height: 20px;
    background-size: cover;
  }
  &.topChart {
    .medal {
      &-1 {
        background-image: url(${gold_medal});
      }
      &-2 {
        background-image: url(${silver_medal});
      }
      &-3 {
        background-image: url(${copper_medal});
      }
    }
    .crown {
      &-1 {
        background-image: url(${gold_crown});
      }
      &-2 {
        background-image: url(${silver_crown});
      }
      &-3 {
        background-image: url(${copper_crown});
      }
    }
    .number {
      &-1 {
        background-image: url(${one});
      }
      &-2 {
        background-image: url(${two});
      }
      &-3 {
        background-image: url(${there});
      }
    }
  }
`;

export default class extends Component<TopChartProps, TopChartState> {
  declare chartWrapEl: HTMLDivElement | null | undefined;
  declare isViewOriginalData: boolean | undefined;
  declare isLinkageData: boolean | undefined;
  private unsubscribeChartTheme?: () => void;

  constructor(props: TopChartProps) {
    super(props);
    this.state = {
      originalCount: 0,
      count: 0,
      dropdownVisible: false,
      offset: {},
      match: null,
      linkageMatch: null,
      newYaxisList: [],
    };
  }
  override componentDidMount() {
    this.unsubscribeChartTheme = subscribeChartThemeChange(() => this.forceUpdate());
    this.setCount(this.props);
  }

  override componentWillUnmount() {
    this.unsubscribeChartTheme?.();
  }

  override componentDidUpdate(prevProps: TopChartProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(this.props.reportData.yaxisList, prevProps.reportData.yaxisList)) {
        this.setCount(this.props);
      }
    }
  }
  setCount(props: TopChartProps) {
    const { map, yaxisList } = props.reportData;
    const newYaxisList = formatYaxisList(map, yaxisList);
    const { summary = {} } = props.reportData;
    const value = summary.sum || 0;
    const count = formatrChartValue(value, false, newYaxisList);
    this.setState({
      newYaxisList,
      originalCount: value.toLocaleString() == count ? 0 : value.toLocaleString(),
      count,
    });
  }
  handleClick = (event: MouseEvent<HTMLDivElement>, data: TopChartRow) => {
    const { reportData, isMobile } = this.props;
    const { xaxes, appId, reportId, name, reportType, style } = reportData;
    const param: Record<string, unknown> = {};
    const linkageMatch: LinkageMatch = {
      sheetId: appId,
      reportId,
      reportName: name,
      reportType,
      filters: [],
    };

    if (xaxes.cid) {
      const isNumber = isFormatNumber(xaxes.controlType);
      const value = data.originalX;
      param[xaxes.cid] = isNumber && value ? Number(value) : value;
      linkageMatch.value = value;
      linkageMatch.filters.push({
        controlId: xaxes.controlId,
        values: [param[xaxes.cid]],
        controlName: xaxes.controlName,
        controlValue: data.name,
        type: xaxes.controlType,
        control: xaxes,
      });
    }

    if (_.isArray(style.autoLinkageChartObjectIds) && style.autoLinkageChartObjectIds.length) {
      linkageMatch.onlyChartIds = style.autoLinkageChartObjectIds;
    }

    const isAll = Boolean(this.isViewOriginalData && this.isLinkageData);
    const { left, top } = this.chartWrapEl?.getBoundingClientRect() || { left: 0, top: 0 };
    this.setState(
      {
        dropdownVisible: isAll,
        offset: {
          x: event.clientX - left + (isMobile ? -100 : 0),
          y: event.clientY - top,
        },
        match: param,
        linkageMatch,
      },
      () => {
        if (!isAll && this.isViewOriginalData) {
          this.handleRequestOriginalData();
        }

        if (!isAll && this.isLinkageData) {
          this.handleAutoLinkage();
        }
      },
    );
  };
  handleRequestOriginalData = () => {
    const { isThumbnail } = this.props;
    const { match } = this.state;
    const data = {
      isPersonal: false,
      match,
    };
    this.setState({ dropdownVisible: false });
    if (isThumbnail) {
      this.props.onOpenChartDialog(data);
    } else {
      this.props.requestOriginalData(data);
    }
  };
  handleAutoLinkage = () => {
    const { linkageMatch } = this.state;
    this.props.onUpdateLinkageFiltersGroup(linkageMatch);
    this.setState({
      dropdownVisible: false,
    });
  };
  getBgColor = (data: TopChartRow) => {
    const { themeColor, projectId, reportData, linkageMatch, customPageConfig = {} } = this.props;
    const { chartColor, chartColorIndex = 1 } = customPageConfig;
    const styleConfig = reportData.style || {};
    const style =
      chartColor && chartColorIndex >= (styleConfig.chartColorIndex || 0)
        ? { ...styleConfig, ...chartColor }
        : styleConfig;
    const colors = getChartColors(style, themeColor, projectId || '');
    const color = colors[0] || '';

    if (!_.isEmpty(linkageMatch)) {
      if (linkageMatch.value === data.originalX) {
        return color;
      } else {
        return new TinyColor(color).setAlpha(0.3).toRgbString();
      }
    }

    return color;
  };
  renderIndex(index: number) {
    const { style } = this.props.reportData;
    const { topStyle } = style;

    if ([1, 2, 3].includes(index) && topStyle) {
      return <div className={cx('top', `${topStyle}-${index}`)}></div>;
    }

    return <span>{index}</span>;
  }
  renderOverlay() {
    return (
      <Menu className="chartMenu" style={{ width: 160 }}>
        <Menu.Item onClick={this.handleAutoLinkage} key="autoLinkage">
          <div className="flexRow valignWrapper">
            <Icon icon="link1" className="mRight8 textTertiary Font20 autoLinkageIcon" />
            <span>{_l('联动')}</span>
          </div>
        </Menu.Item>
        <Menu.Item onClick={this.handleRequestOriginalData} key="viewOriginalData">
          <div className="flexRow valignWrapper">
            <Icon icon="table" className="mRight8 textTertiary Font18" />
            <span>{_l('查看原始数据')}</span>
          </div>
        </Menu.Item>
      </Menu>
    );
  }
  renderHeader() {
    const { xaxes, yaxisList, style = {} } = this.props.reportData;
    const { valueProgressVisible } = style;
    return (
      <div className="flexRow valignWrapper item itemHeader">
        <div className="index alignItemsCenter justifyContentCenter flexRow">{_l('排行')}</div>
        <div className="name ellipsis mRight8" style={valueProgressVisible ? { width: '20%' } : { flex: 1 }}>
          {xaxes.rename || xaxes.controlName}
        </div>
        {valueProgressVisible && <div className="valueProgressWrap Visibility" />}
        <div className="flexRow valignWrapper yaxisList">
          {yaxisList.map(item => (
            <div key={item.controlId} className="value ellipsis" style={{ width: `${100 / yaxisList.length}%` }}>
              {item.rename || item.controlName}
            </div>
          ))}
        </div>
      </div>
    );
  }
  renderItem(data: TopChartRow, index: number, progressControlId: string | undefined, maxValue: number) {
    const { projectId, reportData, isViewOriginalData, isLinkageData, isThumbnail, sourceType } = this.props;
    const { style = {}, yaxisList, displaySetup, xaxes } = reportData;
    const { valueProgressVisible } = style;
    const isUserHead = xaxes.displayMode === 'fieldStyle' && data.name;

    const renderName = () => {
      const config = {
        className: 'name ellipsis mRight8',
        style: valueProgressVisible ? { width: '20%' } : { flex: 1 },
      };

      if (isUserHead) {
        const { accountId, fullname, avatar } = window.safeParse(data.name);
        return (
          <div {...config} title={fullname}>
            <div className="userWrap flexRow alignItemsCenter pointer">
              <div className="userHead" style={{ width: '30px' }}>
                <UserCard
                  sourceId={accountId}
                  projectId={projectId || (localStorage as Storage & { currentProjectId?: string }).currentProjectId}
                  newPageChat={!isThumbnail || sourceType === 2}
                >
                  <img className="circle w100" src={avatar} />
                </UserCard>
              </div>
              <div className="mLeft6 flex ellipsis">{fullname}</div>
            </div>
          </div>
        );
      }

      return (
        <div {...config} title={data.name == null ? '' : String(data.name)}>
          {data.name}
        </div>
      );
    };

    return (
      <div
        className="flexRow valignWrapper item"
        key={index}
        onClick={event => {
          this.isViewOriginalData = displaySetup.showRowList && isViewOriginalData;
          this.isLinkageData =
            isLinkageData &&
            !(_.isArray(style.autoLinkageChartObjectIds) && style.autoLinkageChartObjectIds.length === 0);
          if (this.isViewOriginalData || this.isLinkageData) {
            if (isUserHead) {
              const { fullname } = window.safeParse(data.name);
              data.name = fullname;
            }

            this.handleClick(event, data);
          }
        }}
      >
        <div className="index alignItemsCenter justifyContentCenter flexRow">
          {this.renderIndex(index + 1)}
        </div>
        {renderName()}
        {valueProgressVisible && (
          <div className="valueProgressWrap">
            <div
              className="progress"
              style={{
                width: `${getProgressWidth(progressControlId ? data[progressControlId] : undefined, maxValue)}%`,
                backgroundColor: this.getBgColor(data),
              }}
            />
          </div>
        )}
        <div className="flexRow valignWrapper yaxisList">
          {yaxisList.map(item => (
            <div
              key={item.controlId}
              className="value ellipsis"
              style={{ width: `${100 / yaxisList.length}%` }}
            >
              {formatrChartValue(data[item.controlId], false, yaxisList, item.controlId, false)}
            </div>
          ))}
        </div>
      </div>
    );
  }
  renderTopChart(chartTheme: ChartTheme) {
    const { reportData, isMobile } = this.props;
    const { map, yaxisList, sorts } = reportData;
    const data = formatTopChartData(map);
    const progressControlId = getProgressControlId(sorts, yaxisList);
    const values = data
      .map(data => (progressControlId ? Number(data[progressControlId]) : NaN))
      .filter(value => Number.isFinite(value));
    const maxValue = _.max(values) || 0;
    return (
      <TopChartContent
        className={cx('h100 topChart', { isMobile })}
        $chartTheme={chartTheme}
        yaxisListLength={yaxisList.length}
      >
        <ScrollView>
          <Fragment>
            {yaxisList.length > 1 && this.renderHeader()}
            {data.map((data, index) => this.renderItem(data, index, progressControlId, maxValue))}
          </Fragment>
        </ScrollView>
      </TopChartContent>
    );
  }
  override render() {
    const { count, originalCount, dropdownVisible, offset } = this.state;
    const { reportData, customPageConfig = {}, isThumbnail } = this.props;
    const { summary, displaySetup = {} } = reportData;
    const { pageStyleType, widgetBgColor } = customPageConfig;
    const isDark = isChartDarkMode({ pageStyleType, isThumbnail });
    const chartTheme = resolveChartThemeTokens({ isDark, widgetBgColor });
    const showTotal = displaySetup.showTotal && !_.isEmpty(summary);

    return (
      <div
        className="flex flexColumn chartWrapper minHeight0 topChart Relative"
        style={{ color: chartTheme.textPrimary, fontFamily: chartTheme.fontFamily }}
        ref={el => {
          this.chartWrapEl = el;
        }}
      >
        <Dropdown
          open={dropdownVisible}
          onOpenChange={dropdownVisible => {
            this.setState({ dropdownVisible });
          }}
          trigger={['click']}
          placement="bottomLeft"
          popupRender={() => this.renderOverlay()}
        >
          <div className="Absolute" style={{ width: 1, height: 1, left: offset.x, top: offset.y }}></div>
        </Dropdown>
        {showTotal ? (
          <div className="summaryWrap pBottom10">
            <span>{formatSummaryName(summary)}: </span>
            <Tooltip title={originalCount ? originalCount : null}>
              <span className="count">{count}</span>
            </Tooltip>
          </div>
        ) : null}
        <div className={showTotal ? 'showTotalHeight' : 'h100'}>{this.renderTopChart(chartTheme)}</div>
      </div>
    );
  }
}
