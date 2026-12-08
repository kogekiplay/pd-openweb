import React, { Component } from 'react';
import { shallowEqual } from 'react-redux';
import PropTypes from 'prop-types';
import Icon from 'ming-ui/components/Icon';
import { dropdownOptions, emptyCheckedItems, hasItems, hasValue, isChoiceOption } from './boundary';
import type {
  CheckedItems,
  ChoiceOption,
  DropdownKey,
  DropdownLabel,
  DropdownMenuProps,
  DropdownOption,
  MenuState,
  ValuedOption,
} from './types';

class MultipleDropdownMenu extends Component<DropdownMenuProps, MenuState> {
  declare search: HTMLInputElement | null | undefined;
  declare focusTimer: ReturnType<typeof setTimeout> | undefined;
  declare static defaultProp: Partial<DropdownMenuProps>;

  constructor(props: DropdownMenuProps) {
    super(props);

    this.state = {
      /**
       * 已选中的值
       */
      value: null,
      /**
       * 当前层级的选项
       */
      options: dropdownOptions(this.props.options || []),
      /**
       * 筛选出的选项
       */
      availOptions: [],
      /**
       * 所有父级选项
       */
      list: [],
      /**
       * 已选中的选项
       */
      checkedItems: emptyCheckedItems(),
      /**
       * 筛选文本
       */
      filterText: '',
    };
  }

  /**
   * 状态初始化
   */
  init = (props: DropdownMenuProps) => {
    this.initValue(props);
    this.initOptions(props);
  };

  /**
   * 获取 value 和 checkedItems
   */
  getValue = (props: DropdownMenuProps) => {
    const value = props.value || null;
    const checkedItems: CheckedItems = emptyCheckedItems();
    let values: Array<DropdownKey | DropdownKey[] | null | undefined> = [];

    if (!props.multipleSelect) {
      values.push(value);
    } else {
      if (Array.isArray(value)) values = value;
      else if (value === null) values = [];
      else throw new TypeError('Multiple selection needs an ID array');
    }

    if (values && values.length) {
      for (const i in values) {
        if (values[i]) {
          const id = values[i];
          const dictionaryKey = Array.isArray(id) ? id.toString() : id;
          if (dictionaryKey !== null && dictionaryKey !== undefined)
            checkedItems[dictionaryKey] = Array.isArray(id)
              ? null
              : this.getItem(dropdownOptions(props.options || []), dictionaryKey);
        }
      }
    }

    return {
      value,
      checkedItems,
    };
  };

  /**
   * 初始化 value 和 checkedItems
   */
  initValue = (props: DropdownMenuProps) => {
    const { value, checkedItems } = this.getValue(props);

    this.setState({
      value,
      checkedItems,
    });
  };

  /**
   * 初始化 options 和 list
   */
  initOptions = (props: DropdownMenuProps) => {
    const { value, checkedItems } = this.getValue(props);

    this.setState({
      value,
      options: dropdownOptions(props.options || []),
      availOptions: dropdownOptions(props.options || []),
      list: [],
      checkedItems,
      filter: '',
    });
  };

  override componentDidMount() {
    this.init(this.props);
  }

  /**
   * 递归查找指定选项
   */

  override componentDidUpdate(prevProps: DropdownMenuProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.value !== prevProps.value) {
        this.initValue(this.props);
      }

      if (this.props.options !== prevProps.options) {
        this.initOptions(this.props);
      }

      if (!this.props.openMenu || !this.props.filter || this.props.disabled) clearTimeout(this.focusTimer);
      if (this.props.openMenu && this.props.filter && !this.props.disabled && !prevProps.openMenu) {
        clearTimeout(this.focusTimer);
        this.focusTimer = setTimeout(() => {
          if (this.props.openMenu && !this.props.disabled) this.search?.focus();
        }, 100);
      }
    }
  }

  override componentWillUnmount() {
    clearTimeout(this.focusTimer);
  }

  /**
   * 递归查找指定选项
   */
  getItem(items: DropdownOption[], value: DropdownKey): ValuedOption | null {
    for (const i in items) {
      if (items[i]) {
        const item = items[i];

        if (hasValue(item) && item.value === value) {
          return item;
        }

        if (item.items) {
          const result = this.getItem(item.items, value);

          if (result) {
            return result;
          }
        }
      }
    }

    return null;
  }

  /**
   * 展开显示子选项
   */
  showSubItems = (e: React.MouseEvent<HTMLElement, MouseEvent>, item: ChoiceOption) => {
    e.preventDefault();
    e.stopPropagation();

    if (this.props.disabled || item.disabled) {
      return;
    }

    const list = this.state.list;
    let options = this.state.options;

    if (this.props.multipleLevel && hasItems(item)) {
      list.push(item);
      options = item.items;
    }

    this.setState(
      {
        options,
        list,
      },
      () => {
        this.filterList();
      },
    );
  };

  /**
   * 点击选项
   */
  itemOnClick = (e: React.MouseEvent<HTMLDivElement, MouseEvent>, item: ChoiceOption) => {
    e.preventDefault();
    e.stopPropagation();

    if (this.props.disabled || item.disabled) {
      return;
    }

    /**
     * 操作后是否隐藏菜单
     */
    let autoHide = true;

    if (!this.props.multipleSelect) {
      let label: DropdownLabel | DropdownLabel[] = item.label;

      if (this.props.multipleLevel) {
        label = this.state.list.map(_item => {
          return _item.label;
        });
        label.push(item.label);
      }

      this.props.onChange(e, item.value, label, autoHide);

      this.setState({
        value: item.value,
      });
    } else {
      autoHide = false;

      const checkedItems: CheckedItems = emptyCheckedItems();

      for (const key in this.state.checkedItems) {
        if (this.state.checkedItems[key]) {
          const checkedItem = this.state.checkedItems[key];
          checkedItems[key] = checkedItem;
        }
      }

      if (checkedItems[item.value]) {
        checkedItems[item.value] = null;
      } else {
        checkedItems[item.value] = item;
      }

      const values: DropdownKey[] = [];
      const labels: DropdownLabel[] = [];

      for (const key in checkedItems) {
        if (checkedItems[key]) {
          const checkedItem = checkedItems[key];
          if (checkedItem) {
            values.push(checkedItem.value);
            labels.push(checkedItem.label);
          }
        }
      }

      if (this.props.maxSelectNum) {
        if (values.length > this.props.maxSelectNum) {
          alert(_l('最多只能选择 %0 个选项', this.props.maxSelectNum), 3);
          return;
        }
      }

      this.props.onChange(e, values, labels, autoHide);

      this.setState({
        checkedItems,
      });
    }
  };

  /**
   * 取消选中制定项目
   */
  unCheckItem = (e: React.MouseEvent<HTMLElement, MouseEvent>, item: ValuedOption) => {
    e.preventDefault();
    e.stopPropagation();
    if (this.props.disabled) return;

    const checkedItems: CheckedItems = emptyCheckedItems();

    for (const key in this.state.checkedItems) {
      if (this.state.checkedItems[key]) {
        const _item = this.state.checkedItems[key];

        if (key !== item.value) {
          checkedItems[key] = _item;
        }
      }
    }

    const values: DropdownKey[] = [];
    const labels: DropdownLabel[] = [];

    for (const key in checkedItems) {
      if (checkedItems[key]) {
        const checkedItem = checkedItems[key];
        if (checkedItem) {
          values.push(checkedItem.value);
          labels.push(checkedItem.label);
        }
      }
    }

    this.props.onChange(e, values, labels, false);

    this.setState({
      checkedItems,
    });
  };

  /**
   * 清空已选中的项目
   */
  clearCheckedItems = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.preventDefault();
    e.stopPropagation();

    if (this.props.disabled) return;
    this.props.onChange(e, [], [], false);

    this.setState({
      checkedItems: emptyCheckedItems(),
    });
  };

  /**
   * 返回上一级选项
   */
  back = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    e.preventDefault();
    e.stopPropagation();

    if (this.props.disabled) return;
    const list = this.state.list;
    list.pop();

    let options: DropdownOption[] = [];

    if (list.length > 0) {
      options = list[list.length - 1]?.items || [];
    } else {
      options = dropdownOptions(this.props.options || []);
    }

    this.setState({
      list,
      options,
      availOptions: options,
      filter: '',
    });
  };

  /**
   * 更新筛选文本
   */
  updateFilterText = (event: React.ChangeEvent<HTMLInputElement, HTMLInputElement>) => {
    const text = event.target.value;

    this.setState(
      {
        filter: text,
      },
      () => {
        this.filterList();
      },
    );
  };

  /**
   * 筛选选项
   */
  filterList = () => {
    const list: DropdownOption[] = [];

    this.state.options.map(item => {
      if (item.type) {
        list.push(item);
      }

      if (
        item.value &&
        (this.filterLabel(item).indexOf(this.state.filter || '') >= 0 ||
          this.filterLabel(item)
            .toLowerCase()
            .indexOf(this.state.filter || '') >= 0)
      ) {
        list.push(item);
      }

      return null;
    });

    this.setState({
      availOptions: list,
    });
  };

  filterLabel(item: DropdownOption): string {
    if (typeof item.label !== 'string') throw new TypeError('A filtered option needs a string label');
    return item.label;
  }

  override render() {
    /**
     * 清空按钮
     */
    let clearBtn: React.JSX.Element | null = null;
    /**
     * 已选中的项目列表
     */
    let pills: React.JSX.Element | null = null;

    if (this.props.multipleLevel && this.props.multipleSelect) {
      const pillItems: React.JSX.Element[] = [];

      for (const key in this.state.checkedItems) {
        const item = this.state.checkedItems[key];
        if (item) {
          pillItems.push(
            <li key={item.value}>
              <div className="label">
                <span title={item.label}>{item.label}</span>
              </div>
              <Icon
                icon="close"
                onClick={e => {
                  this.unCheckItem(e, item);
                }}
              />
            </li>,
          );
        }
      }

      if (pillItems.length) {
        clearBtn = (
          <button
            onClick={e => {
              this.clearCheckedItems(e);
            }}
          >
            {_l('清除选择')}
          </button>
        );

        pills = <ul className="multi-dropdown-pills">{pillItems}</ul>;
      }
    }

    /**
     * 标题区域
     */
    let menuNav: React.JSX.Element | null = null;
    let filterBox: React.JSX.Element | null = null;

    if (this.props.filter) {
      filterBox = (
        <div
          className="flexRow li dropdown-nav"
          style={{
            padding: '0 var(--space-4) 0 14px',
            height: 36,
            alignItems: 'center',
            borderBottom: '1px solid var(--color-border-secondary)',
            marginBottom: 5,
          }}
        >
          <Icon icon="search" className="textSecondary Font14" />
          <input
            name="multipleDropdownMenu"
            autoComplete="off"
            type="text"
            ref={search => {
              this.search = search;
            }}
            className="mLeft5 flex Border0 placeholderColor w100"
            placeholder={this.props.filterHint}
            onChange={event => {
              this.updateFilterText(event);
            }}
          />
        </div>
      );
    }

    /**
     * 标题下方的分隔线
     */
    let divider: React.JSX.Element | null = null;

    if (this.props.multipleLevel || this.props.multipleSelect) {
      divider = <div className="li divider" key="divider-0" />;
      if (this.state.list.length < 1) {
        menuNav = (
          <div className={this.props.multipleHideDropdownNav ? 'Hidden' : 'li dropdown-nav'} key="nav">
            <div>
              <div className="label">
                <span>{_l('请选择')}</span>
              </div>
              {clearBtn}
            </div>
          </div>
        );
      } else {
        menuNav = (
          <div className="li dropdown-nav back" key="nav" onClick={this.back}>
            <Icon icon="arrow-left-border" />
            <div>
              <div className="label">
                <span>{_l('返回')}</span>
              </div>
              {clearBtn}
            </div>
          </div>
        );
      }
    }

    /**
     * 当前显示的项目列表
     */
    let menuItems = this.state.availOptions.map((item, i) => {
      if (item.type && item.type === 'header') {
        // 副标题
        return (
          <li className="dropdown-header" key={`header-${i}`}>
            {item.label}
          </li>
        );
      } else if (item.type && item.type === 'divider') {
        // 分隔线
        return <li className="divider" key={`divider-${i}`} />;
      } else if (isChoiceOption(item)) {
        // 普通选项
        const classList = [];

        if (
          (!this.props.multipleSelect && item.value === this.state.value) ||
          (this.props.multipleSelect && this.state.checkedItems[item.value])
        ) {
          // 已选中
          classList.push('checked');
        }

        if (this.props.disabled || item.disabled) {
          // 已禁用
          classList.push('disabled');
        }

        const classNames = classList.join(' ');

        // 多选选项的 checkbox
        let checkIcon: React.JSX.Element | null = null;

        if (this.props.multipleSelect) {
          const checked = !!this.state.checkedItems[item.value];

          if (checked) {
            checkIcon = (
              <span className="check-icon">
                <span className="rect">
                  <Icon icon="ok" />
                </span>
              </span>
            );
          } else {
            checkIcon = (
              <span className="check-icon">
                <span className="rect" />
              </span>
            );
          }
        }

        // 多级数据子选项箭头
        let arrowIcon: React.JSX.Element | null = null;
        let className = '';

        if (this.props.multipleLevel && item.items && item.items.length) {
          arrowIcon = (
            <Icon
              className="arrow"
              icon="arrow-right-border"
              onClick={e => {
                this.showSubItems(e, item);
              }}
            />
          );
          className = 'arrow';
        }

        return (
          <li className={classNames} key={`${item.value}-${i}`}>
            <div
              className={className}
              onClick={e => {
                this.itemOnClick(e, item);
              }}
            >
              {checkIcon}
              <div className="label">
                <span title={typeof item.label === 'string' ? item.label : ''}>{item.label}</span>
              </div>
            </div>
            {arrowIcon}
          </li>
        );
      }
      return null;
    });

    if (!this.props.options || !this.props.options.length) {
      menuItems = [
        <li className="disabled" key="item-empty">
          <div>
            <div className="label">
              <span title={this.props.emptyHint}>{this.props.emptyHint}</span>
            </div>
          </div>
        </li>,
      ];
    }

    return (
      <ul className="multi-dropdown-menu">
        {menuNav}
        {filterBox}
        {pills}
        {divider}
        <ul className="list">{menuItems}</ul>
      </ul>
    );
  }
}

MultipleDropdownMenu.propTypes = {
  value: PropTypes.any,
  openMenu: PropTypes.bool,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.any,
      value: PropTypes.any,
      type: PropTypes.oneOf(['header', 'divider']),
      disabled: PropTypes.bool,
      item: PropTypes.any,
    }),
  ),
  emptyHint: PropTypes.string,
  multipleLevel: PropTypes.bool,
  multipleSelect: PropTypes.bool,
  filter: PropTypes.bool,
  filterHint: PropTypes.string,
  onChange: PropTypes.func,
};

MultipleDropdownMenu.defaultProp = {
  value: null,
  openMenu: false,
  options: [],
  emptyHint: '',
  multipleLevel: false,
  multipleSelect: false,
  filter: false,
  filterHint: '',
  onChange: () => {},
};

export default MultipleDropdownMenu;
