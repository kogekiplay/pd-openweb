import React from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import update from 'immutability-helper';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Dropdown, Icon, SortableList, Support } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { SYSTEM_CONTROLS } from 'worksheet/constants/enum';
import { SYSTEM_DATE_CONTROL } from 'src/pages/widgetConfig/config/widget';
import { filterSysControls } from 'src/pages/widgetConfig/util';
import { isOtherShowFeild } from 'src/pages/widgetConfig/util';
import { getCanSelectColumnsForSort } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { getSortData } from 'src/utils/control';

const Wrap = styled.div`
  .addCondition .Dropdown--input {
    padding: 0 !important;
  }
`;
const ConditionsWrap = styled.div`
  .operateBtn {
    cursor: pointer;
    font-size: var(--font-2xl);
    color: var(--color-text-tertiary);
    margin: 0 var(--space-1);
    line-height: 36px;

    &:hover {
      color: var(--color-primary-text);
    }

    &.disabled {
      color: var(--color-border-primary) !important;
    }
  }
  .tipsIcon {
    left: -38px;
    line-height: 36px;
  }
  .ming.Dropdown,
  .dropdownTrigger {
    overflow: hidden;
  }
`;

const Item = (props: ApiPayload) => {
  const { sortConditions = [], columns, condition = {}, info = {}, DragHandle, canClear } = props;
  const { index } = info;
  const canDelete = canClear || !(index === 0 && sortConditions.length === 1);
  const canAdd = sortConditions.length < (columns.length < 5 ? columns.length : 5);
  const control = _.find(columns, i => i.controlId === condition.controlId);
  let controlType = control ? (control.type === 30 ? control.sourceControlType : control.type) : '';
  return (
    <Wrap className="flexRow alignItemsCenter mBottom10">
      <DragHandle className="alignItemsCenter flexRow">
        <Icon className="mRight5 Font14 Hand" icon="drag" />
      </DragHandle>
      <div className="flexRow flex" style={{ position: 'relative' }} key={condition.controlId}>
        {[9, 10, 11].includes(controlType) && (
          <Tooltip
            placement="bottom"
            title={
              <span>
                {_l(
                  '按照记录当时存储的选项序号进行排序。当每次修改了选项顺序后，需要重新刷新历史数据的选项序号以校准排序。',
                )}
                <Support
                  className="InlineBlock"
                  type={3}
                  href="https://help.mingdao.com/worksheet/batch-refresh"
                  text={_l('点击了解更多')}
                />
              </span>
            }
          >
            <i className="icon-info tipsIcon Font16 Absolute textTertiary" />
          </Tooltip>
        )}
        <Dropdown
          border
          openSearch
          isAppendToBody
          menuStyle={{ width: 200 }}
          className="flex mRight10 filterColumns"
          value={condition.controlId}
          data={props.getCanSelectColumns(condition.controlId)}
          searchNull={() => {
            return <div className="TxtCenter">{_l('暂无搜索结果')}</div>;
          }}
          onChange={value => {
            if (value !== condition.controlId) {
              props.handleChangeSortControl(index, value);
            }
          }}
          {...(isOtherShowFeild(control)
            ? { renderError: () => <span className="Red">{_l('%0(无效类型)', control.controlName)}</span> }
            : !control
              ? { renderError: () => <span className="Red">{_l('字段已删除')}</span> }
              : {})}
        />
        <Dropdown
          border
          isAppendToBody
          className="flex mRight6"
          value={condition.isAsc ? 2 : 1}
          data={props.getSortTypes(condition.controlId)}
          onChange={value => {
            if (value !== (condition.isAsc ? 2 : 1)) {
              props.handleChangeSortType(index, value);
            }
          }}
        />
        <Icon
          className={cx('operateBtn', { disabled: !canDelete })}
          icon="remove_circle_outline"
          onClick={() => {
            if (canDelete) props.handleDeleteCondition(condition.controlId);
          }}
        />
        {props.forViewControl ? (
          <Dropdown
            openSearch
            isAppendToBody
            menuStyle={{ width: 200 }}
            className="addCondition"
            data={props.getCanSelectColumns()}
            onChange={value => props.handleAddConditionByValue(index, value)}
            renderPointer={() => {
              return <Icon className={cx('operateBtn', { disabled: !canAdd })} icon="add_circle_outline" />;
            }}
          />
        ) : (
          <Icon
            className={cx('operateBtn', { disabled: !canAdd })}
            icon="add_circle_outline"
            onClick={() => {
              if (canAdd) props.handleAddCondition(index);
            }}
          />
        )}
      </div>
    </Wrap>
  );
};

interface SortConditionsProps {
  sortConditions?: ApiPayload;
  columns?: ApiPayload;
  forViewControl?: ApiPayload;
  helperClass?: string | undefined;
  [key: string]: ApiPayload;
}

export default class SortConditions extends React.Component<any, any> {
  declare props: Readonly<SortConditionsProps>;

  static override propTypes = {
    showSystemControls: PropTypes.bool,
    sortConditions: PropTypes.arrayOf(PropTypes.shape({})),
    columns: PropTypes.arrayOf(PropTypes.shape({})),
    onChange: PropTypes.func,
  };

  static defaultProps = {
    columns: [],
    onChange: () => {},
  };

  constructor(props: SortConditions['props']) {
    super(props);
    this.state = this.getNewState(props);
  }

  override componentDidUpdate(prevProps: SortConditions['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      if (
        !_.isEqual(prevProps.sortConditions, this.props.sortConditions) ||
        !_.isEqual(prevProps.columns, this.props.columns)
      ) {
        this.setState(this.getNewState(this.props));
      }
    }
  }

  getNewState = (props: SortConditions['props']) => {
    props = props || this.props;
    const { showSystemControls, sortConditions, isSubList, onlyShowSystemDateControl } = props;
    let { columns } = props;

    if (showSystemControls) {
      columns = columns
        .filter((column: { controlId: string }) => !_.find(SYSTEM_CONTROLS, c => c.controlId === column.controlId))
        .concat(SYSTEM_CONTROLS);
    }

    if (onlyShowSystemDateControl) {
      columns = filterSysControls(columns).concat(SYSTEM_DATE_CONTROL);
    }

    return {
      columns,
      sortConditions:
        sortConditions && sortConditions.length ? sortConditions : [{ controlId: 'ctime', isAsc: !!isSubList }], //子表默认旧的在前，视图默认新的在前
    };
  };

  handleChange = (newSortConditions: ApiPayload) => {
    const { onChange } = this.props;
    onChange(newSortConditions);
  };

  handleChangeSortControl = (index: number, value: ApiPayload) => {
    const { sortConditions } = this.state;
    const newSortConditions = update(sortConditions, {
      [index]: {
        $set: {
          controlId: value,
          isAsc: this.getSortTypes(value)[0]!.value === 2,
        },
      },
    });
    this.handleChange(newSortConditions);
  };

  handleChangeSortType = (index: number, value: ApiPayload) => {
    const { sortConditions } = this.state;
    const newSortConditions = update(sortConditions, {
      [index]: {
        $merge: {
          isAsc: value === 2,
        },
      },
    });
    this.handleChange(newSortConditions);
  };

  handleAddCondition = (index: number) => {
    const newCondition = this.getCanSelectColumns()[0];

    if (!newCondition) {
      return;
    }

    const { sortConditions } = this.state;
    const newSortConditions = update(sortConditions, {
      $splice: [
        [
          index + 1,
          0,
          {
            controlId: newCondition.value,
            isAsc: this.getSortTypes(newCondition.value!)[0]!.value === 2,
          },
        ],
      ],
    });
    this.handleChange(newSortConditions);
  };

  handleAddConditionByValue = (index: number, value: ApiPayload) => {
    const { sortConditions } = this.state;
    const newSortConditions = update(sortConditions, {
      $splice: [
        [
          index + 1,
          0,
          {
            controlId: value,
            isAsc: this.getSortTypes(value)[0]!.value === 2,
          },
        ],
      ],
    });
    this.handleChange(newSortConditions);
  };

  handleDeleteCondition = (controlId: string) => {
    const { sortConditions } = this.state;
    const newSortConditions = sortConditions.filter((sc: { controlId: string }) => sc.controlId !== controlId);
    this.handleChange(newSortConditions);
  };

  getCanSelectColumns = (controlId?: string) => {
    const { columns, sortConditions } = this.state;
    return getCanSelectColumnsForSort(controlId, columns, sortConditions);
  };

  getSortTypes = (controlId: string) => {
    const { columns } = this.state;
    const control = _.find(columns, c => c.controlId === controlId) || {};
    return getSortData(control.type, control);
  };

  //拖拽排序
  handleSortEnd = (listNew: ApiPayload) => {
    this.handleChange(listNew);
  };

  renderConditions = () => {
    const { columns, sortConditions } = this.state;
    return (
      <div className={this.props.forViewControl ? 'mTop16' : 'mTop24'}>
        <SortableList
          itemKey="controlId"
          items={sortConditions}
          useDragHandle
          onSortEnd={this.handleSortEnd}
          helperClass={cx('sortConditionsViewControl', this.props.helperClass)}
          renderItem={options => (
            <Item
              {...this.props}
              {...options}
              index={options.index}
              sortConditions={sortConditions}
              condition={options.item}
              key={'item_' + options.index}
              info={{ index: options.index }}
              columns={columns}
              handleChangeSortControl={this.handleChangeSortControl}
              handleChangeSortType={this.handleChangeSortType}
              handleDeleteCondition={this.handleDeleteCondition}
              handleAddCondition={this.handleAddCondition}
              getSortTypes={this.getSortTypes}
              getCanSelectColumns={this.getCanSelectColumns}
              handleAddConditionByValue={this.handleAddConditionByValue}
            />
          )}
        />
      </div>
    );
  };

  override render() {
    const { className } = this.props;
    return <ConditionsWrap className={cx(className, 'sortConditions')}>{this.renderConditions()}</ConditionsWrap>;
  }
}
