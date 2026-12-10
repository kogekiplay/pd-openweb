import { Component } from 'react';
import { generate } from '@ant-design/colors';
import { Col, Dropdown, Menu, Row } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { isChartDarkMode, resolveChartThemeTokens, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import { PURE_PAPER } from 'src/common/theme/palette';
import { browserIsMobile } from 'src/utils/common';
import { toFixed } from 'src/utils/control';
import { isFormatNumber, isTimeControl } from '../common/controlUtils';
import { formatContrastTypes } from '../common/timeUtils';
import { loadPresetImage, normalizePresetImageIndex } from '../components/ChartStyle/components/BgPicker/presetImages';
import { defaultNumberChartStyle, sizeTypes } from '../enum';
import { formatrChartValue, getStyleColor } from './common';

const isMobile = browserIsMobile();

const Wrap = styled.div<{
  $textPrimary: string;
  $textSecondary: string;
  columnCount: number;
  bgStyleValue?: string | undefined;
}>`
  --number-chart-text-primary: ${props => props.$textPrimary};
  --number-chart-text-secondary: ${props => props.$textSecondary};
  color: var(--number-chart-text-primary);
  justify-content: center;
  &.oneNumberWrap {
    height: 40%;
    margin: auto 0;
    border-radius: var(--radius-lg);
  }
  &.verticalAlign-top {
    align-items: flex-start;
    overflow-y: auto;
    overflow-x: hidden;
    > .ant-row {
      width: 100%;
    }
  }
  &.verticalAlign-center {
    align-items: flex-start;
    overflow-y: auto;
    overflow-x: hidden;
    > .ant-row {
      width: 100%;
      margin: auto 0;
    }
  }
  .wrap-center,
  .wrap-left {
    overflow: hidden;
    border-radius: var(--radius-lg);
    transition: background-color 0.2s;
    &.oneNumber {
      padding-left: 0;
      padding-right: 0;
      margin: 0 10px;
    }
    &.hover:hover {
      cursor: pointer;
      background-color: ${props => (props.bgStyleValue ? 'transparent' : 'var(--color-background-hover)')};
    }
  }
  .wrap-center {
    padding: var(--space-5) var(--space-2);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    .svgIconWrap {
      margin-bottom: var(--space-3);
    }
  }
  .wrap-left {
    padding: 30px var(--space-6);
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    justify-content: flex-start;
    .svgIconWrap {
      margin-right: var(--space-4);
    }
  }
  &.multiRow {
    .wrap-center {
      padding: var(--space-2) var(--space-2);
    }
    .wrap-left {
      padding: var(--space-3) var(--space-6);
    }
  }
  .svgIconWrap {
    width: 60px;
    height: 60px;
    &.square {
      border-radius: var(--radius-sm);
    }
    &.circle {
      border-radius: 50%;
    }
    &.svgIconSize28 {
      width: 60px;
      height: 60px;
      svg {
        transform: scale(1);
      }
    }
    &.svgIconSize42 {
      width: 70px;
      height: 70px;
      svg {
        transform: scale(1.2);
      }
    }
    &.svgIconSize80 {
      width: 80px;
      height: 80px;
      svg {
        transform: scale(1.4);
      }
    }
    &.svgIconSize120 {
      width: 90px;
      height: 90px;
      svg {
        transform: scale(1.6);
      }
    }
  }
  .ant-row {
    width: 100%;
  }
  .ant-col {
    position: relative;
    &:nth-child(${props => props.columnCount}n)::after {
      display: none;
    }
    &:last-child::after {
      display: none;
    }
    &::after {
      content: '';
      height: 70%;
      width: 1px;
      position: absolute;
      top: 50%;
      right: 0;
      transform: translateY(-50%);
      background-color: var(--color-border-secondary);
    }
  }
  .ant-col-5 {
    flex: 0 0 20%;
    max-width: 20%;
  }
`;

const NumberChartContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  .contentWrapper {
    width: 100%;
    min-height: 20px;
    display: flex;
  }
  &.numberChartAlign-center,
  &.numberChartAlign-left {
    min-width: 0;
  }
  &.numberChartAlign-center {
    max-width: 100%;
    .name {
      text-align: center;
    }
    .textWrap {
      align-items: center;
      justify-content: center;
    }
  }
  &.numberChartAlign-left {
    .textWrap {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }
  .subTextWrap > .w100:first-of-type {
    margin-top: var(--space-2);
  }
  .flexWrap {
    flex-wrap: wrap;
  }
  .contrastWrap,
  .minorWrap {
    margin-bottom: var(--space-1);
    align-items: center !important;
  }
  .count {
    font-size: ${props => props.fontSize}px !important;
    line-height: ${props => props.fontSize + 5}px !important;
    width: 100%;
    color: var(--number-chart-text-primary);
    font-weight: 500;
  }
`;

const getMap = (map, contrast, contrastMap) => {
  if (map.length) return map;
  if (contrast.length) return contrast;
  if (contrastMap.length) return contrastMap;
  return [];
};

const formatData = ({ map, contrast, contrastMap, displaySetup, yaxisList, isTime }) => {
  const result = [];
  const data = fillMap(map, contrast, contrastMap);
  const isHide = yaxisList.length === 1 && yaxisList[0].emptyShowType === 0;
  data.forEach((item, index: number) => {
    if (index) {
      item.value.forEach((n, i) => {
        const minorList = result[i].minorList || [];
        const control = _.find(yaxisList, { controlId: item.c_id }) || {};
        result[i].minorList = minorList.concat({
          name: control.rename || control.controlName,
          value: n.v || 0,
          controlId: item.c_id,
        });
      });
    } else {
      const contrastList = _.get(contrast[index], 'value') || [];
      const contrastMapList = _.get(contrastMap[index], 'value') || [];
      item.value.forEach((n, index: number) => {
        const contrastData: Record<string, any> = {};

        if (isTime) {
          contrastData.lastContrastValue = _.get(contrastList[index], 'v') || (displaySetup.contrast ? 0 : null);
          contrastData.contrastValue = _.get(contrastMapList[index], 'v') || (displaySetup.contrastType ? 0 : null);
        } else {
          contrastData.lastContrastValue =
            _.get(_.find(contrastList, { originalX: n.originalX }), 'v') || (displaySetup.contrast ? 0 : null);
          contrastData.contrastValue =
            _.get(_.find(contrastMapList, { originalX: n.originalX }), 'v') || (displaySetup.contrastType ? 0 : null);
        }

        result.push({
          originalId: n.originalX,
          name: n.x || _l('空'),
          value: n.v || 0,
          ...contrastData,
        });
      });
    }
  });
  return result.filter(data => {
    if (isHide && !data.value && !data.contrastValue && !data.lastContrastValue) {
      return false;
    } else {
      return true;
    }
  });
};

const fillMap = (map, contrast, contrastMap) => {
  if (map.length) {
    return map;
  } else {
    const mapData = getMap(map, contrast, contrastMap);
    return mapData.map(data => {
      const { value = [] } = data;
      return {
        ...data,
        value: value.map(data => {
          return { ...data, v: 0 };
        }),
      };
    });
  }
};

const getControlMinAndMax = map => {
  const result = {};
  map.forEach(item => {
    const values = item.value.map(n => n.v);
    const min = _.min(values) || 0;
    const max = _.max(values) || 0;
    result[item.c_id] = {
      min,
      max,
      center: (max + min) / 2,
    };
  });
  return result;
};

export const isNumberChartMultiRow = ({
  oneNumber,
  count,
  columnCount,
}: {
  oneNumber: boolean;
  count: number;
  columnCount: number;
}): boolean => !oneNumber && columnCount > 0 && count > columnCount;

const LEGACY_NUMBER_CHART_TEXT_COLORS: Record<string, string> = {
  '151515': 'var(--color-text-primary)',
  '333': 'var(--color-text-primary)',
  '333333': 'var(--color-text-primary)',
  '757575': 'var(--color-text-secondary)',
};

export const replaceColor = (
  data,
  customPageConfig: { numberChartColor?: string; numberChartColorIndex?: number } = {},
  themeColor,
) => {
  const { numberChartColor, numberChartColorIndex = 1 } = customPageConfig;

  const resolveColor = color => {
    if (typeof color === 'string' && color.startsWith('#')) {
      const mapped = LEGACY_NUMBER_CHART_TEXT_COLORS[color.slice(1).toLowerCase()];
      if (mapped) return mapped;
    }
    if (color === 'DARK_COLOR' && themeColor) return themeColor;
    if (color === 'LIGHT_COLOR' && themeColor) {
      const lightColor = isChartDarkMode()
        ? generate(themeColor, { theme: 'dark', backgroundColor: '#' + '161616' })[0]
        : generate(themeColor)[0];
      return lightColor || themeColor;
    }
    return color;
  };

  if (!data.bgStyleValue && numberChartColor && numberChartColorIndex >= (data.numberChartColorIndex || 0)) {
    return {
      ...data,
      fontColor: numberChartColor,
    };
  }

  data = _.clone(data);
  data.titleColor = resolveColor(data.titleColor || defaultNumberChartStyle.titleColor);
  data.fontColor = resolveColor(data.fontColor);
  data.iconColor = resolveColor(data.iconColor);
  return data;
};

export default class extends Component<any, any> {
  declare isUnmounted: boolean | undefined;
  private unsubscribeChartTheme?: () => void;

  constructor(props) {
    super(props);
    this.state = {
      dropdownVisible: false,
      offset: {},
      param: null,
      linkageMatch: null,
      isLinkageMatch: false,
      presetBgImage: null,
      presetBgImageIndex: null,
    };
  }
  override componentDidMount() {
    this.isUnmounted = false;
    this.unsubscribeChartTheme = subscribeChartThemeChange(() => this.forceUpdate());
    this.updatePresetBgImage();
    this.updateNumberHeader();
  }
  override componentDidUpdate(prevProps) {
    if (this.getPresetBgImageIndex(prevProps) !== this.getPresetBgImageIndex(this.props)) {
      this.updatePresetBgImage();
    }

    if (
      _.get(prevProps, 'reportData.displaySetup.showTitle') !== _.get(this.props, 'reportData.displaySetup.showTitle')
    ) {
      this.updateNumberHeader();
    }
  }
  override componentWillUnmount() {
    this.unsubscribeChartTheme?.();
    this.isUnmounted = true;
  }
  getPresetBgImageIndex = props => {
    const { reportData = {} } = props;
    const { xaxes = {}, yaxisList = [], style = {} } = reportData;
    const { numberChartStyle = {} } = style;
    const { bgStyleValue, bgImageIndex } = numberChartStyle;
    const oneNumber = !xaxes.controlId && yaxisList.length === 1;

    return oneNumber && bgStyleValue === 'image' ? normalizePresetImageIndex(bgImageIndex) : null;
  };
  updatePresetBgImage = () => {
    const presetBgImageIndex = this.getPresetBgImageIndex(this.props);
    const loadId = (this.presetBgImageLoadId || 0) + 1;
    this.presetBgImageLoadId = loadId;

    if (!presetBgImageIndex) {
      if (this.state.presetBgImage || this.state.presetBgImageIndex) {
        this.setState({
          presetBgImage: null,
          presetBgImageIndex: null,
        });
      }

      return;
    }

    loadPresetImage(presetBgImageIndex)
      .then(presetBgImage => {
        if (this.isUnmounted || loadId !== this.presetBgImageLoadId) {
          return;
        }

        this.setState({
          presetBgImage,
          presetBgImageIndex,
        });
      })
      .catch(() => {
        if (this.isUnmounted || loadId !== this.presetBgImageLoadId) {
          return;
        }

        this.setState({
          presetBgImage: null,
          presetBgImageIndex,
        });
      });
  };
  updateNumberHeader = () => {
    const { sourceType, isThumbnail } = this.props;
    const { reportId, xaxes, yaxisList, displaySetup } = this.props.reportData;
    const el = document.querySelector(`.statisticsCard-${reportId}`);
    const parentElement = _.get(el, 'parentElement.parentElement');

    if (!isThumbnail) {
      return;
    }

    if (yaxisList.length === 1 && !xaxes.controlId && sourceType && !isMobile) {
      if (parentElement) {
        el.classList.add('hideNumberChartName');
        el.classList.add('hideChartHeader');
      }
    } else {
      if (parentElement && displaySetup.showTitle) {
        el.classList.remove('hideNumberChartName');
        el.classList.remove('hideChartHeader');
      }
    }
  };
  getParentNode() {
    const { isThumbnail, reportData } = this.props;
    const { reportId } = reportData;
    return isThumbnail
      ? document.querySelector(isMobile ? `.statisticsCard-${reportId}` : `.statisticsCard-${reportId} .content`)
      : document.querySelector(`.ChartDialog .chart .flex`);
  }
  getControlName = id => {
    const { yaxisList } = this.props.reportData;
    const control = _.find(yaxisList, { controlId: id }) || {};
    return control.rename || control.controlName;
  };
  handleClick = (event, data: Record<string, any> = {}) => {
    const { xaxes, appId, reportId, name, reportType, style, displaySetup, map } = this.props.reportData;
    const param = {};
    const linkageMatch = {
      sheetId: appId,
      reportId,
      reportName: name,
      reportType,
      filters: [],
    };
    this.isViewOriginalData = displaySetup.showRowList && this.props.isViewOriginalData;
    this.isLinkageData =
      this.props.isLinkageData &&
      !(_.isArray(style.autoLinkageChartObjectIds) && style.autoLinkageChartObjectIds.length === 0) &&
      xaxes.controlId;
    if (data.isTotal || _.isEmpty(map)) {
      return;
    }

    if (xaxes.cid) {
      const { originalId } = data;
      const isNumber = isFormatNumber(xaxes.controlType);
      param[xaxes.cid] = isNumber && originalId ? Number(originalId) : originalId;
      linkageMatch.value = originalId;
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

    const isAll = this.isViewOriginalData && this.isLinkageData;
    const { x, y } = this.getParentNode().getBoundingClientRect();
    this.setState(
      {
        dropdownVisible: isAll,
        offset: {
          x: event.pageX - x + (isMobile ? -100 : 0),
          y: event.pageY - y,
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
      isLinkageMatch: true,
    });
  };
  getBgStyles = () => {
    const { themeColor, reportData } = this.props;
    const { numberChartStyle = {} } = reportData.style;
    const { bgStyleValue, fillType = 1 } = numberChartStyle;

    if (bgStyleValue === 'color') {
      const { bgColor = PURE_PAPER } = numberChartStyle;
      const { iconColor } = replaceColor({ iconColor: bgColor }, {}, themeColor);
      return { backgroundColor: iconColor };
    }

    if (bgStyleValue === 'gradient') {
      const { gradient } = numberChartStyle;
      return { background: `linear-gradient(${gradient})` };
    }

    if (bgStyleValue === 'image') {
      const { bgImageIndex } = numberChartStyle;
      const { presetBgImage, presetBgImageIndex } = this.state;
      const src = normalizePresetImageIndex(bgImageIndex) === presetBgImageIndex ? presetBgImage : null;

      if (!src) {
        return {};
      }

      return {
        backgroundImage: `url(${src})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }

    if (bgStyleValue === 'custom' && fillType === 1) {
      const { displaySetup } = reportData;
      const previewUrl = displaySetup.previewUrl || displaySetup.imageUrl;
      return {
        backgroundImage: `url(${previewUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }

    return {};
  };
  renderBgImage = () => {
    const { reportData } = this.props;
    const { numberChartStyle = {} } = reportData.style;
    const { bgStyleValue, fillType = 1 } = numberChartStyle;

    if (bgStyleValue === 'custom' && fillType === 3) {
      const { displaySetup } = reportData;
      const previewUrl = displaySetup.previewUrl || displaySetup.imageUrl;
      return previewUrl ? <img src={previewUrl} className="w100 h100 Absolute" /> : null;
    }

    return null;
  };
  renderContrast({
    value,
    contrastValue,
    name,
    controlId,
    isContrastValue,
  }: {
    name?: string;
    controlId?: string;
    [key: string]: any;
  }) {
    const { filter, displaySetup = {}, style, yaxisList } = this.props.reportData;
    const { ignoreToday } = filter;
    const percentage = ((value - contrastValue) / contrastValue) * 100;
    const positiveNumber = percentage >= 0;
    const { numberChartStyle = {} } = style;
    const { contrastValueShowPercent = true, contrastValueShowNumber = false, contrastValueDot = 2 } = numberChartStyle;
    const contrastColor = _.isUndefined(numberChartStyle.contrastColor)
      ? style.contrastColor
      : numberChartStyle.contrastColor;
    const isEquality = value && contrastValue ? value === contrastValue : false;
    const { text: tipsText } =
      formatContrastTypes(filter).filter(
        item =>
          item.value === displaySetup.contrastType && (item.ignoreToday ? ignoreToday === item.ignoreToday : true),
      )[0] || {};

    if (!_.isNumber(contrastValue)) {
      return null;
    }

    return (
      <div className="w100 flexRow textWrap flexWrap contrastWrap Font14">
        <div className="mRight5" style={{ color: 'var(--number-chart-text-secondary)' }}>
          {name}
          {isContrastValue && tipsText && ` (${tipsText})`}
        </div>
        {contrastValue && percentage ? (
          <Tooltip title={contrastValue} overlayInnerStyle={{ textAlign: 'center' }}>
            <div
              className={`${
                positiveNumber ? (contrastColor ? 'Red' : 'DepGreen') : contrastColor ? 'DepGreen' : 'Red'
              }`}
            >
              <div className="valignWrapper flexRow alignItemsCenter justifyContentCenter flexWrap">
                {isEquality ? null : (
                  <Icon className="mRight3" icon={`${positiveNumber ? 'worksheet_rise' : 'worksheet_fall'}`} />
                )}
                {contrastValueShowPercent && (
                  <span className={cx('bold mRight5', { textSecondary: isEquality })}>
                    {`${toFixed(Math.abs(percentage), contrastValueDot)}%`}
                  </span>
                )}
                {contrastValueShowNumber && (
                  <span className={cx('bold', { textSecondary: isEquality })}>
                    {contrastValueShowPercent
                      ? `(${formatrChartValue(value - contrastValue, false, yaxisList, controlId)})`
                      : formatrChartValue(value - contrastValue, false, yaxisList, controlId)}
                  </span>
                )}
              </div>
            </div>
          </Tooltip>
        ) : (
          <span className="range" style={{ color: 'var(--number-chart-text-primary)' }}>
            {contrastValue ? 0 : '- -'}
          </span>
        )}
      </div>
    );
  }
  /**
   * 【第四个形参 itemKey】这个方法返回的是一个 <Col>，两个调用点都是
   * list.map(...) 直接铺开，没有 key，React 报
   *   Each child in a list should have a unique "key" prop.
   *   Check the render method of `div`.
   * key 只能由调用方给（它才知道自己在列表里的位置），所以从外面传进来。
   */
  renderMapItem(data, controlMinAndMax, span: number, itemKey?: string | number) {
    const { isLinkageMatch } = this.state;
    const {
      linkageMatch,
      isViewOriginalData,
      reportData,
      themeColor,
      customPageConfig = {},
      layoutType,
      isThumbnail,
    } = this.props;
    const { pageStyleType = 'light' } = customPageConfig;
    const mobileFontSize = isMobile || layoutType === 'mobile' ? this.props.mobileFontSize : 0;
    const { xaxes, yaxisList, style, filter, displaySetup, desc } = reportData;
    const { controlId, name, value, lastContrastValue, contrastValue, minorList = [], descVisible } = data;
    const newYaxisList = yaxisList.map(data => {
      return {
        ...data,
        emptyShowType: data.emptyShowType === 0 ? 1 : data.emptyShowType,
      };
    });
    const hideVisible = xaxes.controlId && yaxisList.length === 1;
    const formatrValue = formatrChartValue(value, false, hideVisible ? yaxisList : newYaxisList, controlId);
    const { numberChartStyle = defaultNumberChartStyle } = style;
    const {
      iconVisible,
      textAlign,
      icon,
      iconColor,
      shape,
      fontSize,
      fontColor,
      titleColor,
      lastContrastText,
      contrastText,
    } = replaceColor(numberChartStyle, customPageConfig, themeColor);
    const newFontSize = mobileFontSize || fontSize;
    const titleFontSize = mobileFontSize
      ? mobileFontSize - 5
      : _.get(_.find(sizeTypes, { value: fontSize }), 'titleValue') || 15;
    const contrastTypes = formatContrastTypes(filter);
    const oneNumber = !xaxes.controlId && yaxisList.length === 1;
    const rule = _.get(displaySetup.colorRules[0], 'dataBarRule') || {};
    const getFontColor = !_.isEmpty(rule)
      ? getStyleColor({
          value: rule.controlId ? _.get(_.find(minorList, { controlId: rule.controlId }), 'value') || value : value,
          controlMinAndMax,
          rule,
          controlId: rule.controlId || yaxisList[0].controlId,
        })
      : (() => {
          if (numberChartStyle.bgStyleValue && oneNumber) {
            return fontColor;
          }

          return pageStyleType === 'dark' && !isThumbnail ? themeColor : fontColor;
        })();
    const getTitleColor = (() => {
      if (numberChartStyle.bgStyleValue && oneNumber && titleColor !== 'var(--color-text-primary)') {
        return titleColor;
      }

      return 'var(--number-chart-text-primary)';
    })();
    const isOpacity = !_.isEmpty(linkageMatch) && isLinkageMatch ? linkageMatch.value !== data.originalId : false;
    return (
      <Col key={itemKey} span={span} onClick={event => (!oneNumber ? this.handleClick(event, data) : _.noop())}>
        <div
          style={{ opacity: isOpacity ? 0.3 : undefined }}
          className={cx(`wrap-${textAlign}`, {
            oneNumber,
            hover: displaySetup.showRowList && isViewOriginalData && !isMobile,
          })}
        >
          {iconVisible && oneNumber && (
            <div
              className={cx('svgIconWrap valignWrapper justifyContentCenter', shape, `svgIconSize${newFontSize}`)}
              style={{ backgroundColor: iconColor }}
            >
              <SvgIcon url={`${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`} fill="var(--color-white)" size={32} />
            </div>
          )}
          <NumberChartContent className={cx('flex', `numberChartAlign-${textAlign}`)} fontSize={newFontSize}>
            <Tooltip
              title={value.toLocaleString() == formatrValue ? null : value.toLocaleString()}
              overlayInnerStyle={{ textAlign: 'center' }}
            >
              <div className="contentWrapper textWrap flexColumn">
                {name && (oneNumber ? displaySetup.showTitle : true) && (
                  <div className="flexRow valignWrapper w100 mBottom2">
                    <div className="flex ellipsis name" style={{ fontSize: titleFontSize, color: getTitleColor }}>
                      {name}
                    </div>
                    {descVisible && desc && (
                      <Tooltip title={desc} placement="bottom">
                        <Icon icon="info" className="Font18 pointer textTertiary mLeft7 mRight7 InlineBlock mTop2" />
                      </Tooltip>
                    )}
                  </div>
                )}
                <div className="flexRow">
                  <div
                    className="ellipsis count"
                    style={{ color: getFontColor === 'var(--color-text-primary)' ? undefined : getFontColor }}
                  >
                    {formatrValue || 0}
                  </div>
                </div>
              </div>
            </Tooltip>
            <div className="w100 subTextWrap">
              {this.renderContrast({
                value,
                contrastValue: lastContrastValue,
                name: lastContrastText || _l('环比'),
                controlId: data.controlId,
              })}
              {(!!contrastTypes.length || [4, 8, 11, 21].includes(filter.rangeType)) &&
                this.renderContrast({
                  value,
                  contrastValue,
                  name: contrastText || _l('同比'),
                  controlId: data.controlId,
                  isContrastValue: true,
                })}
              {minorList.map((data, index) => (
                <div key={index} className="w100 flexRow textWrap minorWrap Font14">
                  <div className="mRight5 textSecondary name">{data.name}</div>
                  <div>{formatrChartValue(data.value, false, newYaxisList, data.controlId)}</div>
                </div>
              ))}
            </div>
          </NumberChartContent>
        </div>
      </Col>
    );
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
  override render() {
    const { mobileCount = 1, layoutType, reportData, sourceType, isThumbnail, customPageConfig = {} } = this.props;
    const { pageStyleType, widgetBgColor } = customPageConfig;
    const isDark = isChartDarkMode({ pageStyleType, isThumbnail });
    const {
      name,
      xaxes,
      map,
      contrast = [],
      contrastMap = [],
      displaySetup = {},
      summary,
      yaxisList,
      style,
    } = reportData;
    const { numberChartStyle = {} } = style;
    const { dropdownVisible, offset } = this.state;
    const isTime = isTimeControl(xaxes.controlType);
    const list = xaxes.controlId
      ? formatData({ map, contrast, contrastMap, displaySetup, yaxisList, isTime })
      : fillMap(map, contrast, contrastMap);
    const totalIsHide = yaxisList.length === 1 && yaxisList[0].emptyShowType === 0 && !summary.sum;
    const oneNumber = !xaxes.controlId && yaxisList.length === 1;
    const backgroundStyle = oneNumber ? this.getBgStyles() : {};
    const chartBgColor = backgroundStyle.backgroundColor ?? widgetBgColor;
    const { textPrimary, textSecondary, fontFamily } = resolveChartThemeTokens({ isDark, widgetBgColor: chartBgColor });
    const defaultColumnCount = oneNumber ? 1 : numberChartStyle.columnCount || 4;
    const columnCount = isMobile || layoutType === 'mobile' ? mobileCount : defaultColumnCount;
    const showTotal = displaySetup.showTotal && xaxes.controlId;
    const count = list.length + (showTotal ? 1 : 0);
    const newColumnCount = columnCount > count ? count : columnCount;
    const isMultiRow = isNumberChartMultiRow({ oneNumber, count, columnCount: newColumnCount });
    const span = Math.ceil(24 / newColumnCount);
    const controlMinAndMax = getControlMinAndMax(map);
    return (
      <Wrap
        className={cx(
          'numberChart flexRow h100 Relative',
          `verticalAlign-${numberChartStyle.allowScroll ? 'top' : 'center'}`,
          { oneNumberWrap: oneNumber && !isThumbnail, multiRow: isMultiRow },
        )}
        columnCount={newColumnCount}
        $textPrimary={textPrimary}
        $textSecondary={textSecondary}
        bgStyleValue={oneNumber ? numberChartStyle.bgStyleValue : undefined}
        onClick={event => (oneNumber ? this.handleClick(event, list[0]) : _.noop())}
        style={{ fontFamily, ...backgroundStyle }}
      >
        {oneNumber && this.renderBgImage()}
        <Row gutter={[8, 0]}>
          {showTotal &&
            !!list.length &&
            !totalIsHide &&
            this.renderMapItem(
              {
                value: summary.sum,
                name: summary.name,
                lastContrastValue: displaySetup.contrast ? summary.contrastSum || 0 : null,
                contrastValue: displaySetup.contrastType ? summary.contrastMapSum || 0 : null,
                isTotal: true,
              },
              controlMinAndMax,
              span,
              'total',
            )}
          {xaxes.controlId
            ? list.map((data, index: number) => this.renderMapItem(data, controlMinAndMax, span, data.c_id || index))
            : list.map((data, index: number) =>
                this.renderMapItem(
                  {
                    controlId: data.c_id,
                    value: _.get(data, 'value[0].v') || 0,
                    name: isMobile
                      ? list.length === 1
                        ? null
                        : this.getControlName(data.c_id)
                      : sourceType && list.length === 1
                        ? name
                        : this.getControlName(data.c_id),
                    descVisible: !isMobile && sourceType && list.length === 1,
                    lastContrastValue: _.get(contrast[index], 'value[0].v') || (displaySetup.contrast ? 0 : null),
                    contrastValue: _.get(contrastMap[index], 'value[0].v') || (displaySetup.contrastType ? 0 : null),
                  },
                  controlMinAndMax,
                  span,
                  data.c_id || index,
                ),
              )}
          {!list.length &&
            this.renderMapItem(
              {
                value: 0,
                name: isMobile ? null : name,
                descVisible: sourceType,
                lastContrastValue: displaySetup.contrast ? 0 : null,
                contrastValue: displaySetup.contrastType ? 0 : null,
              },
              controlMinAndMax,
              24,
            )}
        </Row>
        <Dropdown
          open={dropdownVisible}
          onOpenChange={dropdownVisible => {
            this.setState({ dropdownVisible });
          }}
          trigger={['click']}
          placement="bottomLeft"
          popupRender={() => this.renderOverlay()}
        >
          <div className="Absolute" style={{ left: offset.x, top: offset.y }}></div>
        </Dropdown>
      </Wrap>
    );
  }
}
