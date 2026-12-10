import { Component } from 'react';
import type { MouseEvent, TouchEvent } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Tooltip } from 'ming-ui/antd-components';
import type { TooltipProps } from 'ming-ui/antd-components/Tooltip';
import { getDefaultData } from 'src/pages/widgetConfig/config/score.js';
import { getAdvanceSetting } from 'src/pages/widgetConfig/util/setting.js';
import { browserIsMobile } from 'src/utils/common';
import { getStringBytes } from 'src/utils/common';
import type { ControlAdvancedSetting, FormControl } from 'src/utils/controlTypes';
import Icon from './Icon';

const CustomScoreWrap = styled.div`
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;

  .StarScore-item {
    cursor: pointer;
    margin-right: 3px;
    i {
      font-size: var(--font-lg);
    }
    &:last-child {
      margin-right: 0;
    }
  }
  .mobileStyle {
    flex: 1;
    margin-right: 0;
    text-align: center;
  }

  .text {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const CustomScoreIcon = styled.div`
  .scoreIcon {
    transition: 0.3s;
    color: ${props => props.color || 'var(--color-text-placeholder)'};
    &:hover {
      color: ${props => props.color || 'var(--color-border-primary)'};
    }
  }
`;

type ScoreEvent = MouseEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>;
type ScoreData = { advancedSetting?: ControlAdvancedSetting | null | undefined; enumDefault?: number | undefined };
interface CustomScoreProps {
  data?: object | undefined;
  score?: number | string | undefined;
  // Some older wrappers declare the value as a string and stringify it before saving.
  callback?: { handle(score: number | string, event: ScoreEvent): void }['handle'] | undefined;
  disabled?: boolean | undefined;
  hover?: (() => unknown) | undefined;
  hideTip?: boolean | undefined;
  hideText?: boolean | undefined;
  from?: string | undefined;
  backgroundColor?: string | undefined;
  className?: string | undefined;
}

class CustomScore extends Component<CustomScoreProps, { score: number | string; lastScore: number | string }> {
  static override propTypes = {
    /**
     * 配置信息
     */
    data: PropTypes.object,
    /**
     * 评分数
     */
    score: PropTypes.number,
    /**
     * 回调函数
     */
    callback: PropTypes.func,
    /**
     * 是否禁用
     */
    disabled: PropTypes.bool,
    /**
     * hover 上的回调函数
     */
    hover: PropTypes.func,
    /**
     * 不显示 tip
     */
    hideTip: PropTypes.bool,
  };
  static defaultProps = {
    score: 0,
    callback: () => {},
    disabled: false,
    hover: () => false,
  };
  constructor(props: CustomScoreProps) {
    super(props);
    this.state = {
      score: this.props.score!,
      lastScore: this.props.score!,
    };

    if (this.props['disabled']) {
      this.onMouseEnter = () => {};

      this.onMouseLeave = () => {};
    } else {
      this.onMouseEnter = this.onMouseEnter.bind(this);
      this.onMouseLeave = this.onMouseLeave.bind(this);
    }

    this.onSelect = this.onSelect.bind(this);
  }

  override componentDidUpdate(prevProps: CustomScoreProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if ('score' in this.props) {
        this.setState({
          score: this.props.score!,
          lastScore: this.props.score!,
        });
      }
    }
  }
  onSelect(index: number, event: ScoreEvent) {
    if (this.props['disabled']) return;
    event.stopPropagation();
    if (index === this.state['lastScore']) {
      index = 0;
    }

    this.setState({
      lastScore: index,
      score: index,
    });
    this.props.callback!(index, event);
  }
  onMouseEnter(index: number) {
    this.setState({
      score: index,
    });
  }
  onMouseLeave() {
    const { lastScore } = this.state;
    this.setState({
      score: lastScore,
    });
  }

  override render() {
    const { score, lastScore } = this.state;
    const { className, data: rawData = {}, hideTip, hideText = false, from, backgroundColor } = this.props;
    const data = rawData as ScoreData;
    const isOldData = !(data.advancedSetting || {})['itemicon'];
    const settings = isOldData ? { ...getDefaultData(data), showvalue: undefined } : getAdvanceSetting(data as FormControl);
    const { max: rawMax, itemicon, showvalue, itemcolor: defaultColor } = settings;
    const max = Number(rawMax);
    const itemcolor = JSON.parse(defaultColor || '{}');
    const itemnames = getAdvanceSetting(data as FormControl, 'itemnames') || [];
    const list = Array.from({ length: max });
    const isDingTalkPcSlide =
      window.isDingTalk && (location.search.includes('pc_slide=true') || sessionStorage.getItem('dingtalk_pc_slide'));
    const isMobile = isDingTalkPcSlide ? false : browserIsMobile();
    const text = _.get(itemnames[(lastScore as number) - 1], 'value') || lastScore;
    const selectColor =
      (itemcolor.type === 1 ? itemcolor.color : _.get((itemcolor.colors || [])[(score as number) - 1], 'value')) ||
      'var(--color-yellow-dark)';

    return (
      <CustomScoreWrap className={cx('customScoreWrap', className)}>
        {list.map((_item, index) => {
          const tipText = `${_.get(itemnames[index], 'value') || index + 1}`;
          let tipProps: { placement: NonNullable<TooltipProps['placement']>; offset: [number, number] } = {
            placement: 'top',
            offset: [0, 1],
          };

          if (isMobile) {
            if (index === 0 && getStringBytes(tipText) >= 10) {
              tipProps = { placement: 'topLeft', offset: [-12, 1] };
            }

            if (index === list.length - 1 && getStringBytes(tipText) >= 10) {
              tipProps = { placement: 'topRight', offset: [12, 1] };
            }
          }

          return (
            <div
              key={index}
              className={cx('StarScore-item', {
                mobileStyle: isMobile && !this.props['disabled'],
                active: (score as number) > 0 && index < (score as number),
              })}
              {...(isMobile
                ? {
                    onTouchStart: event => this.onSelect(index + 1, event),
                  }
                : {
                    onClick: event => this.onSelect(index + 1, event),
                    onMouseEnter: _event => this.onMouseEnter(index + 1),
                    onMouseLeave: this.onMouseLeave,
                  })}
            >
              <CustomScoreIcon
                color={(score as number) > 0 && index < (score as number) ? selectColor : backgroundColor || 'var(--color-text-disabled)'}
              >
                <Tooltip title={this.props['disabled'] || hideTip ? '' : <span>{tipText}</span>} {...tipProps}>
                  <Icon className={cx('scoreIcon', from === 'recordInfo' ? 'Font24' : 'Font18')} icon={itemicon} />
                </Tooltip>
              </CustomScoreIcon>
            </div>
          );
        })}
        {(showvalue === '1' || isOldData) && !!text && !hideText && (
          <div className="mLeft10 LineHeight16 text">{text}</div>
        )}
      </CustomScoreWrap>
    );
  }
}

export default CustomScore;
