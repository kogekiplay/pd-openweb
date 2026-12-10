import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon, Input } from 'ming-ui';
import { getControlsSorts, sortControlByIds } from 'src/utils/control';
import ChangedIcon from './ChangeByWorksheet';
import SortableColumn from './SortableColumn';
import './ChangeColumn.less';

export interface ChangeColumnProps {
  controlsSorts?: ApiPayload;
  columns?: ApiPayload;
  selected?: ApiPayload;
  [key: string]: ApiPayload;
}

export interface ChangeColumnState {
  controlsSorts?: ApiPayload;
  [key: string]: ApiPayload;
}

export default class ChangeColumn extends Component<any, any> {
  declare props: Readonly<ChangeColumnProps>;
  declare state: Readonly<ChangeColumnState>;

  static override propTypes = {
    placeholder: PropTypes.string,
    layout: PropTypes.number, // 呈现方式 1 dropdown 2 平铺
    noShowCount: PropTypes.bool,
    showColumnLength: PropTypes.number,
    noempty: PropTypes.bool, // 至少显示1个  默认 true
    dragable: PropTypes.bool,
    maxSelectedNum: PropTypes.number,
    min1msg: PropTypes.string,
    advance: PropTypes.bool,
    columns: PropTypes.arrayOf(PropTypes.shape({})),
    selected: PropTypes.arrayOf(PropTypes.string),
    controlsSorts: PropTypes.arrayOf(PropTypes.string),
    onChange: PropTypes.func,
    showTabs: PropTypes.bool,
    showOperate: PropTypes.bool, // 显示全显示、全隐藏操作
    disabled: PropTypes.bool, // 能否操作
    onReset: PropTypes.func, // 自定义重置处理函数
    hideReset: PropTypes.bool, // 是否隐藏重置按钮
  };
  static defaultProps = {
    layout: 1,
    noempty: true,
    dragable: false,
    selected: [],
    columns: [],
    placeholder: _l('搜索字段'),
    showTabs: false,
    showOperate: true,
    disabled: false,
  };

  constructor(props: ChangeColumn['props']) {
    super(props);
    this.state = {
      search: '',
      controlsSorts: getControlsSorts(props.columns, props.controlsSorts),
      focusControlId: undefined,
      retractTabControlIds: [],
    };
  }

  override componentDidUpdate(prevProps: ChangeColumn['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(prevProps.controlsSorts, this.props.controlsSorts)) {
        this.setState({
          controlsSorts: getControlsSorts(this.props.columns, this.props.controlsSorts),
        });
      }
    }
  }

  handleChange({ selected, controlsSorts }: { selected?: string[]; controlsSorts?: string[] } = {}) {
    const { onChange } = this.props;
    onChange({
      selected: sortControlByIds(
        (selected || this.props.selected).map((controlId: string) => ({ controlId })),
        controlsSorts || this.state.controlsSorts,
      ).map(c => c!.controlId),
      newControlSorts: controlsSorts || this.state.controlsSorts,
    });
  }

  isOverRange = (checked: boolean) => {
    const { noempty, min1msg, maxSelectedNum, selected } = this.props;

    if (
      (checked && maxSelectedNum && selected.length >= maxSelectedNum) ||
      (!checked && noempty && selected.length === 1)
    ) {
      alert(checked ? _l('最多显示%0个字段', maxSelectedNum) : min1msg || _l('至少显示一个字段'), 3);
      return true;
    }

    return false;
  };

  handleItemClick = (column: ApiPayload, hideFocus: ApiPayload) => {
    const { selected, columns } = this.props;

    const cheched = !selected.includes(column.controlId);

    if (this.isOverRange(cheched)) return;

    if (!cheched) {
      let _selected = selected.filter((controlId: string) => {
        if (column.type === 52) {
          return (
            controlId !== column.controlId &&
            (columns.find((l: { controlId: string }) => l.controlId === controlId) || {}).sectionId !== column.controlId
          );
        } else if (column.sectionId && selected.includes(column.sectionId)) {
          let _select = _.some(
            selected,
            l => l !== column.controlId && (columns.find((m: { controlId: string }) => m.controlId === l) || {}).sectionId === column.sectionId,
          );
          return column.sectionId === controlId ? _select : controlId !== column.controlId;
        }

        return controlId !== column.controlId;
      });

      this.handleChange({
        selected: _selected,
      });
    } else {
      this.handleChange({
        selected: _.union(
          selected.concat(
            column.controlId,
            column.type === 52 ? columns.filter((l: { sectionId: ApiPayload }) => l.sectionId === column.controlId).map((l: { controlId: string }) => l.controlId) : [],
            column.sectionId &&
              columns.find((l: { controlId: string }) => l.controlId === column.sectionId) &&
              !selected.includes(column.sectionId)
              ? [column.sectionId]
              : [],
          ),
        ),
      });
    }

    this.setState({
      focusControlId: hideFocus ? undefined : column.controlId,
    });
  };

  handleSortEnd = (newItems: ApiPayload, newIndex: number) => {
    const { selected, sortAutoChange } = this.props;
    const param: { selected?: string[] } = {};
    let newList = newItems;

    if (sortAutoChange) {
      const hideTabIndex = _.findIndex(newList, (l: { controlId: string }) => l.controlId === 'hideListCount');
      const newIsShow = newIndex < hideTabIndex + 1;
      const oldIsShow = selected.includes(newList[newIndex].controlId);

      if (newIsShow !== oldIsShow) {
        if (this.isOverRange(!oldIsShow)) {
          this.handleChange({
            ...param,
            controlsSorts: this.state.controlsSorts.map((l: ApiPayload) => l),
          });
          return;
        }

        param.selected = oldIsShow
          ? selected.filter((controlId: string) => controlId !== newList[newIndex].controlId)
          : selected.concat(newList[newIndex].controlId);
      }

      newList = newList.filter((l: { controlId: string }) => !['showListCount', 'hideListCount'].includes(l.controlId));
    }

    const controlsSorts = newList.map((l: { controlId: string }) => l.controlId);

    this.setState({
      focusControlId: newItems[newIndex].controlId,
      controlsSorts,
    });
    this.handleChange({
      ...param,
      controlsSorts,
    });
  };

  setRetractTabControlIds = (value: ApiPayload, type: ApiPayload) => {
    const { retractTabControlIds } = this.state;

    this.setState({
      retractTabControlIds: type ? retractTabControlIds.filter((l: ApiPayload) => l !== value) : retractTabControlIds.concat(value),
    });
  };

  handleClearSearch = (controlId: string) => {
    this.setState({ search: '', focusControlId: controlId }, () => {
      let focusElem = document.querySelector('.columnCheckList .focusColumnItem');

      if (!focusElem) return;

      setTimeout(() => {
        let top = (focusElem as HTMLElement).offsetTop - document.querySelector<HTMLElement>('.columnCheckList')!.offsetTop;
        $('.columnCheckList').scrollTop(top - 40);
      }, 0);
    });
  };

  override render() {
    const {
      placeholder,
      layout,
      advance,
      maxSelectedNum,
      dragable,
      selected,
      columns,
      maxHeight,
      isShowColumns = false,
      sortAutoChange = false,
      hideReset,
      showOperate,
      forbiddenScroll,
      disabled,
      onReset,
    } = this.props;
    const { search, controlsSorts, focusControlId, retractTabControlIds } = this.state;
    const filteredColumns = sortControlByIds(columns, controlsSorts).filter(
      column => column?.controlName?.toLowerCase().indexOf(search.toLowerCase())! > -1,
    );
    const quickOperate = (
      <div className="quickOperate">
        <button
          className="hoverColorPrimary"
          onClick={() => {
            if (maxSelectedNum && columns.length >= maxSelectedNum) {
              alert(_l('最多显示%0个字段', maxSelectedNum), 3);
            }

            this.handleChange({
              selected: columns
                .slice(0, _.isUndefined(maxSelectedNum) ? 10000000 : maxSelectedNum)
                .map((c: { controlId: string }) => c.controlId),
            });
          }}
        >
          {_l('全显示')}
        </button>
        <button
          onClick={() =>
            this.handleChange({
              selected: [],
            })
          }
          className="hoverColorPrimary"
        >
          {_l('全隐藏')}
        </button>
        {isShowColumns && !hideReset && (
          <ChangedIcon
            skipConfirm={!!onReset}
            onOk={
              onReset ||
              (() => {
                this.handleChange({
                  selected: columns
                    .sort((a: { row: ApiPayload; col: ApiPayload }, b: { row: ApiPayload; col: ApiPayload }) => {
                      if (a.row === b.row) {
                        return a.col - b.col;
                      }

                      return a.row - b.row;
                    })
                    .filter((l: { controlId: string }) => l.controlId.length > 20)
                    .slice(0, 50)
                    .map((l: { controlId: string }) => l.controlId),
                  controlsSorts: columns.map((l: { controlId: string }) => l.controlId),
                });
              })
            }
          />
        )}
      </div>
    );

    return (
      <div className={cx('workSheetChangeColumn flexColumn', { advance, hideDrag: !!search || !dragable })}>
        {advance && (
          <div className="searchBar flexRow">
            <Icon icon="search" className="textDisabled" />
            <Input
              value={search}
              placeholder={placeholder}
              autoFocus={true}
              className="flex"
              onChange={value => {
                this.setState({ search: value.trim() });
              }}
            />
            {search && (
              <Icon
                icon="close"
                className="textTertiary Hand hoverColorPrimary"
                onClick={() => {
                  this.setState({ search: '' });
                }}
              />
            )}
            {layout === 2 && !search && quickOperate}
          </div>
        )}
        <div className="sortableList flex" style={{ maxHeight }}>
          <SortableColumn
            disabled={disabled}
            canDrag={dragable && !search}
            items={filteredColumns}
            focusControlId={focusControlId}
            forbiddenScroll={forbiddenScroll}
            selected={selected}
            maxHeight={maxHeight}
            isShowColumns={isShowColumns}
            search={search}
            sortAutoChange={sortAutoChange}
            retractTabControlIds={retractTabControlIds}
            setRetractTabControlIds={this.setRetractTabControlIds}
            handleSortEnd={this.handleSortEnd}
            handleItemClick={this.handleItemClick}
            onClearSearch={this.handleClearSearch}
          />
        </div>
        {layout === 1 && advance && !search && showOperate && quickOperate}
      </div>
    );
  }
}
