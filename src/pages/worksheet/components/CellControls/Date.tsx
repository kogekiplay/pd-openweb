import React from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import Trigger from '@rc-component/trigger';
import ClickAway from 'ming-ui/components/ClickAway';
import { WORKSHEETTABLE_FROM_MODULE } from 'worksheet/constants/enum';
import retryableComponent from 'src/utils/retryableComponent';
import { renderText } from 'src/utils/control';
import EditableCellCon from '../EditableCellCon';
import CellErrorTips from './comps/CellErrorTip';

const DatePicker = retryableComponent(() => import('src/components/Form/DesktopForm/widgets/Date'));

type DateCellProps = Record<string, any> & { cell: { value?: string } };

const ClickAwayable = ClickAway;
export default class Date extends React.Component<DateCellProps, any> {
  static override propTypes = {
    className: PropTypes.string,
    style: PropTypes.shape({}),
    editable: PropTypes.bool,
    isediting: PropTypes.bool,
    updateCell: PropTypes.func,
    popupContainer: PropTypes.any,
    cell: PropTypes.shape({ value: PropTypes.string }),
    value: PropTypes.string,
    needLineLimit: PropTypes.bool,
    updateEditingStatus: PropTypes.func,
    onClick: PropTypes.func,
  };
  constructor(props: DateCellProps) {
    super(props);
    this.state = {
      value: props.cell.value,
    };
  }

  override componentDidUpdate(prevProps: DateCellProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.cell.value !== prevProps.cell.value) {
        this.setState({
          value: this.props.cell.value,
        });
      }
    }
  }

  editIcon = React.createRef();

  handleTableKeyDown = (e: React.KeyboardEvent) => {
    const { updateEditingStatus } = this.props;

    switch (e.key) {
      case 'Escape':
        updateEditingStatus(false);
        break;
      default:
        break;
    }
  };

  handleChange = (value: string) => {
    const { ignoreErrorMessage, tableFromModule, updateCell, updateEditingStatus, onValidate } = this.props;
    const validateResult = onValidate(value);
    const error = validateResult.errorType;

    if (error && !ignoreErrorMessage) {
      if (tableFromModule === WORKSHEETTABLE_FROM_MODULE.SUBLIST) {
        this.setState({
          value,
        });
      }

      return;
    }

    updateCell({
      value,
    });
    this.setState({
      value,
    });
    updateEditingStatus(false);
  };

  handleClear = () => {
    this.handleChange('');
  };

  override render() {
    const {
      className,
      rowFormData = () => [],
      masterData = () => {},
      style,
      tableFromModule,
      needLineLimit,
      cell,
      popupContainer,
      editable,
      isediting,
      rowIndex,
      error,
      updateEditingStatus,
      updateCell,
      onClick,
      fromEmbed,
      ignoreErrorMessage,
      appId,
      masterAppId,
    } = this.props;
    const { value } = this.state;
    let cellPopupContainer = popupContainer;

    if (
      tableFromModule === WORKSHEETTABLE_FROM_MODULE.SUBLIST ||
      tableFromModule === WORKSHEETTABLE_FROM_MODULE.RELATE_RECORD ||
      fromEmbed
    ) {
      cellPopupContainer = () => document.body;
    }

    return (
      <React.Fragment>
        <Trigger
          getPopupContainer={cellPopupContainer}
          popupVisible={isediting && !!error}
          popup={<CellErrorTips error={error} pos={rowIndex === 0 ? 'bottom' : 'top'} />}
          autoDestroy
          // 数字而不是字符串："1051" 在 rc-trigger 5 的类型里是 TS2322（zIndex: number）。
          // 运行时等价：zIndex 是 React 的无单位样式属性，两种写法都出 z-index: 1051。
          zIndex={1051}
          popupAlign={{
            points: rowIndex === 0 ? ['tl', 'bl'] : ['bl', 'tl'],
            offset: rowIndex === 0 ? [0, -3] : [0, 0],
          }}
        >
          <EditableCellCon
            onClick={onClick}
            className={cx(className, { canedit: editable })}
            hideOutline
            style={style}
            iconRef={this.editIcon}
            iconName="bellSchedule"
            iconClassName="dateEditIcon"
            isediting={isediting}
            onIconClick={() => updateEditingStatus(true)}
          >
            {!!value && (
              <div
                className={cx('worksheetCellPureString userSelectNone ellipsis', { linelimit: needLineLimit })}
                title={renderText({ ...cell, value }, { appId: masterAppId || appId })}
              >
                {renderText({ ...cell, value }, { appId: masterAppId || appId })}
              </div>
            )}
            {isediting && error && (
              <CellErrorTips
                error={error}
                color={ignoreErrorMessage ? 'var(--color-warning)' : undefined}
                pos={rowIndex === 0 ? 'bottom' : 'top'}
              />
            )}
          </EditableCellCon>
        </Trigger>
        {isediting && (
          <ClickAwayable
            onClickAwayExceptions={[
              this.editIcon && this.editIcon.current,
              '.ant-picker-dropdown',
              '.cellControlDatePicker',
            ]}
            onClickAway={() => {
              updateEditingStatus(false);
              if (tableFromModule === WORKSHEETTABLE_FROM_MODULE.SUBLIST) {
                if (cell.value !== value) {
                  updateCell({
                    value,
                  });
                }
              }
            }}
          >
            <div className={cx('cellControlDatePicker', className)} style={style}>
              <div className="cellControlDatePickerCon">
                <DatePicker
                  {...cell}
                  {...(tableFromModule === WORKSHEETTABLE_FROM_MODULE.SUBLIST ? { value } : {})}
                  formData={_.isFunction(rowFormData) ? rowFormData() : rowFormData}
                  appId={masterAppId || appId}
                  masterData={masterData()}
                  dropdownClassName="scrollInTable"
                  onChange={this.handleChange}
                  compProps={{
                    showDatePicker: isediting,
                    isCell: true,
                    getPopupContainer: () => document.body,
                  }}
                />
              </div>
            </div>
          </ClickAwayable>
        )}
      </React.Fragment>
    );
  }
}
