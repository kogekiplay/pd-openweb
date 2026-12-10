import React from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import copy from 'copy-to-clipboard';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { redefineComplexControl } from 'worksheet/common/WorkSheetFilter/util';
import { isOtherShowFeild } from 'src/pages/widgetConfig/util';
import { emitter } from 'src/utils/common';
import { fieldCanSort } from 'src/utils/control';
import type { BaseColumnHeadProps } from './baseColumnTypes';
import getTableColumnWidth from './getTableColumnWidth';
import './style.less';

export interface BaseColumnHeadState {
  listVisible?: boolean | undefined;
}

export type { BaseColumnHeadProps } from './baseColumnTypes';

export default class BaseColumnHead extends React.Component<BaseColumnHeadProps, BaseColumnHeadState> {
  declare drag: HTMLSpanElement | null | undefined;

  static override propTypes = {
    disabled: PropTypes.bool,
    canDrag: PropTypes.bool,
    className: PropTypes.string,
    style: PropTypes.shape({}),
    columnIndex: PropTypes.number,
    isAsc: PropTypes.bool,
    control: PropTypes.shape({}),
    showRequired: PropTypes.bool,
    showDropdown: PropTypes.bool,
    renderPopup: PropTypes.func,
    changeSort: PropTypes.func,
    updateSheetColumnWidths: PropTypes.func,
    onMaskClick: PropTypes.func,
  };

  static defaultProps = {
    changeSort: () => {},
    updateSheetColumnWidths: () => {},
  };

  constructor(props: BaseColumnHeadProps) {
    super(props);
    this.state = {};
  }

  override componentDidMount() {
    if (this.drag) {
      this.drag.addEventListener('mousedown', this.handleMouseDown);
    }
  }

  override componentWillUnmount() {
    if (this.drag) {
      this.drag.removeEventListener('mousedown', this.handleMouseDown);
    }
  }

  handleMouseDown = (e: MouseEvent) => {
    const { worksheetId, control, columnStyle, updateSheetColumnWidths, rows = [] } = this.props;
    e.preventDefault();
    if (window.dragclicktimer) {
      clearTimeout(window.dragclicktimer);
      window.dragclicktimer = undefined;
      const tableDom = document.querySelector('.sheetViewTable');

      if (!tableDom) {
        return;
      }

      const result = getTableColumnWidth(tableDom, rows, control, columnStyle, worksheetId);
      (updateSheetColumnWidths || BaseColumnHead.defaultProps.updateSheetColumnWidths)({
        controlId: control.controlId,
        value: result,
      });
    } else {
      if (window.isFirefox) {
        this.resizeColumn(e);
      } else {
        window.dragclicktimer = setTimeout(() => {
          window.dragclicktimer = undefined;
          this.resizeColumn(e);
        }, 200);
      }
    }
  };

  resizeColumn({ clientX }: Pick<MouseEvent, 'clientX'>) {
    const { isLast, columnIndex, control, style, updateSheetColumnWidths } = this.props;
    if (!style) throw new TypeError('Missing column resize style');
    const columnWidth = Number(style.width);
    const tableElement = this.drag?.parentElement?.closest<HTMLElement>('.sheetViewTable');

    if (!tableElement) {
      return;
    }

    const tableId = (tableElement.className.match(/id-([\w-]+)-id/) || [])[1];
    const defaultLeft = clientX - tableElement.getBoundingClientRect().left;
    let maskMinLeft;

    if (control.type === 6 && control.advancedSetting && control.advancedSetting.showtype === '2') {
      maskMinLeft = defaultLeft - (columnWidth - 10) + 120;
    }

    emitter.emit('TRIGGER_CHANGE_COLUMN_WIDTH_MASK_' + tableId, {
      columnIndex,
      columnWidth: columnWidth - (control.appendWidth || 0),
      defaultLeft,
      maskMinLeft,
      target: tableElement,
      callback: (newWidth: number) => {
        (updateSheetColumnWidths || BaseColumnHead.defaultProps.updateSheetColumnWidths)({
          controlId: control.controlId,
          value: newWidth,
        });
        if (isLast) {
          setTimeout(() => {
            const scroll = tableElement.querySelector<HTMLElement>('.scroll-x');
            if (scroll) scroll.scrollLeft = 100000;
          }, 30);
        }
      },
    });
  }

  getSortIcon() {
    const { isAsc } = this.props;

    if (isAsc === true) {
      return <Icon icon="score-up" className="sortIcon" />;
    } else if (isAsc === false) {
      return <Icon icon="score-down" className="sortIcon" />;
    }
    return undefined;
  }

  handleChangeSort = () => {
    const { isAsc, changeSort } = this.props;
    let newSortType;

    if (_.isUndefined(isAsc)) {
      newSortType = false;
    } else if (isAsc === false) {
      newSortType = true;
    }

    (changeSort || BaseColumnHead.defaultProps.changeSort)(newSortType);
  };

  handleCopyControlName = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const name = redefineComplexControl(this.props.control).controlName;
    if (typeof name !== 'string' || name.trim().length === 0) {
      return;
    }
    const res: unknown = copy(name);
    if (res && typeof (res as Promise<unknown>).catch === 'function') {
      (res as Promise<unknown>).catch(() => {});
    }
    alert(_l('复制成功'));
    if (e.type === 'click' && (e as React.MouseEvent).detail > 0) {
      (e.currentTarget as HTMLElement | null)?.blur?.();
    }
    if (this.state.listVisible === true) {
      this.setState({ listVisible: false });
    }
  };

  handleMaskClick = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const { onMaskClick, disabled } = this.props;
    if (disabled || !onMaskClick) {
      return;
    }
    onMaskClick();
    if (e.type !== 'keydown' && (e.type !== 'click' || (e as React.MouseEvent).detail !== 0)) {
      (e.currentTarget as HTMLElement | null)?.blur?.();
    }
    if (this.state.listVisible === true) {
      this.setState({ listVisible: false });
    }
  };

  override render() {
    const {
      disabled,
      disableSort,
      canDrag = true,
      className,
      style,
      showDropdown,
      isLast,
      isAsc,
      showRequired,
      renderPopup,
      getPopupContainer,
      hideMaskIcon = false,
      onMaskClick,
    } = this.props;
    if (!style) throw new TypeError('Missing worksheet column style');
    const { listVisible } = this.state;
    const control = redefineComplexControl(this.props.control);
    const controlType = control.sourceControlType || control.type;
    const canSort = !disableSort && !disabled && fieldCanSort(controlType) && !isOtherShowFeild(control);
    const canCopyName =
      typeof control.controlName === 'string' &&
      control.controlName.trim().length > 0 &&
      !['operates', 'emptyForResize', 'rowHead'].includes(String(control.type));
    const maskData =
      !hideMaskIcon &&
      _.get(control, 'advancedSetting.datamask') === '1' &&
      !(
        _.get(window, 'shareState.isPublicView') ||
        _.get(window, 'shareState.isPublicPage') ||
        _.get(window, 'shareState.isPublicRecord')
      );
    let sustractWidth = 0;

    if (showRequired) {
      sustractWidth += 8;
    }

    if (showRequired && control.required) {
      sustractWidth += 7;
    }

    if (canSort && typeof isAsc !== 'undefined') {
      sustractWidth += 13;
    }

    if (control.desc) {
      sustractWidth += 21;
    }

    const head = (
      <div className={cx('baseColumnHead columnHead allowOutClick', className, { isLast })} style={style}>
        <div className={cx('inner allowOutClick', { hasMask: maskData })}>
          <div
            className={cx('controlName allowOutClick', { 'hoverColorPrimary Hand': canSort })}
            style={{
              width: Number(style.width) - 10,
              height: style.height,
            }}
            onClick={canSort ? this.handleChangeSort : () => {}}
          >
            {showRequired && control.required && <span className="requiredStatus">*</span>}
            <span className="textCon" style={{ maxWidth: `calc(100% - ${sustractWidth}px)` }}>
              <span className="text ellipsis" title={control.controlName}>
                {control.controlName}
              </span>
            </span>
            {canSort && typeof isAsc !== 'undefined' && <span className="sortIcon">{this.getSortIcon()}</span>}
            {control.desc && (
              <Tooltip placement="bottom" title={<span className="preWrap">{control.desc}</span>}>
                <Icon icon="info" className="descIcon" />
              </Tooltip>
            )}
          </div>
          {(canCopyName || (showDropdown && !disabled)) && (
            <span className="headActions">
              {canCopyName && (
                <Tooltip placement="bottom" title={_l('复制字段名称')}>
                  <span
                    className="copyNameIcon Hand"
                    role="button"
                    tabIndex={0}
                    aria-label={_l('复制字段名称')}
                    onMouseDown={e => e.stopPropagation()}
                    onClick={this.handleCopyControlName}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        this.handleCopyControlName(e);
                      }
                    }}
                  >
                    <Icon icon="content-copy" className="hoverColorPrimary Hand" />
                  </span>
                </Tooltip>
              )}
              {showDropdown && !disabled && (
                <span className="dropIcon" onClick={() => this.setState({ listVisible: true })}>
                  <Icon icon="arrow-down-border" className="hoverColorPrimary Hand" />
                </span>
              )}
            </span>
          )}
          {maskData &&
            (onMaskClick && !disabled ? (
              <Tooltip placement="bottom" title={_l('解码')}>
                <span
                  className="maskData maskDataAction Hand"
                  role="button"
                  tabIndex={0}
                  aria-label={_l('解码')}
                  onMouseDown={e => e.stopPropagation()}
                  onClick={this.handleMaskClick}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      this.handleMaskClick(e);
                    }
                  }}
                >
                  <Icon icon="eye_off" className="hoverColorPrimary Font16" />
                </span>
              </Tooltip>
            ) : (
              <Tooltip placement="bottom" title={_l('掩码显示')}>
                <span className="maskData" aria-label={_l('掩码显示')}>
                  <Icon icon="eye_off" className="Font16" />
                </span>
              </Tooltip>
            ))}
        </div>
        {!disabled && canDrag && (
          <span
            ref={drag => {
              this.drag = drag;
            }}
            title={_l('双击自适应宽度')}
            className="resizeDrag Hand"
          ></span>
        )}
      </div>
    );
    return showDropdown && !disabled ? (
      <Trigger
        action={['click']}
        popup={
          renderPopup ? (
            renderPopup({
              closeMenu: () => {
                this.setState({ listVisible: false });
              },
            })
          ) : (
            <span>hello world</span>
          )
        }
        getPopupContainer={getPopupContainer || (() => document.body)}
        popupClassName="filterTrigger"
        {...(listVisible === undefined ? {} : { popupVisible: listVisible })}
        popupAlign={{
          points: Number(style.width) > 180 ? ['tr', 'br'] : ['tl', 'bl'],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
      >
        {head}
      </Trigger>
    ) : (
      head
    );
  }
}
