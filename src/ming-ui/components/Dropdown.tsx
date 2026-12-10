import { Component } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Divider } from 'antd';
import cx from 'classnames';
import Select from 'ming-ui/antd-components/Select';
import type { SelectProps } from 'ming-ui/antd-components/Select';
import Icon from './Icon';
import LoadDiv from './LoadDiv';

/** 下拉里的一项（value 的类型见 DropdownOption）。data 里也可以直接放一组项（数组），组与组之间画分隔线 */
export interface DropdownItem<V = unknown> {
  value?: V | undefined;
  text?: ReactNode;
  /** text 不是字符串时，搜索按它匹配 */
  searchText?: string | undefined;
  disabled?: boolean | undefined;
  /** 在这一项上方画一行灰色小标题 */
  title?: ReactNode;
  /** 只当一行提示文字显示，不能选 */
  isTip?: boolean | undefined;
  className?: string | undefined;
  /** 左侧图标名（icon 是旧名字，两者都认） */
  iconName?: string | undefined;
  icon?: string | undefined;
  iconAtEnd?: boolean | undefined;
  iconHint?: string | undefined;
  /** 取选中项的显示文字时会往下找的子项 */
  children?: readonly DropdownItem<V>[] | undefined;
}

/** 一项 = 调用方自己的项类型 Item（可以带任意额外字段）+ 值类型为 V 的 value */
export type DropdownOption<V = unknown, Item extends DropdownItem<V> = DropdownItem<V>> = Item & {
  value?: V | undefined;
};

export type DropdownData<V = unknown, Item extends DropdownItem<V> = DropdownItem<V>> = readonly (
  DropdownOption<V, Item> | readonly DropdownOption<V, Item>[]
)[];

function isGroup<V, Item extends DropdownItem<V>>(
  item: DropdownOption<V, Item> | readonly DropdownOption<V, Item>[],
): item is readonly DropdownOption<V, Item>[] {
  return Array.isArray(item);
}

/**
 * 两个类型参数都从调用点推出来：
 * - V（值的类型）从 data 里项的 value、value / defaultValue、onChange 回调的参数标注里推；
 * - Item 从 data 推，调用方项上带的额外字段在 renderItem / renderTitle 里照样有类型。
 * 未提供值模型时保持 unknown；额外字段由实际 data 推导，不设置开放索引兜底。
 */
export interface DropdownProps<V = unknown, Item extends DropdownItem<V> = DropdownItem<V>> {
  // 平铺数组和「含分组的数组」分成两支写：写成一个 (项 | 项[])[] 时，项的形状不齐（有的带 disabled、有的不带）
  // 的 data 推不出 Item，会整个报错
  data?: readonly DropdownOption<V, Item>[] | DropdownData<V, Item> | undefined;
  value?: V | undefined;
  defaultValue?: V | undefined;
  /**
   * 参数是选中项的 value。可能是 undefined：给了 cancelAble 时点清除按钮，或者选中的项本身没写 value。
   */
  onChange?: ((value: V | undefined) => void) | undefined;
  /** 输入框右侧带清除按钮 */
  cancelAble?: boolean | undefined;
  placeholder?: ReactNode;
  onVisibleChange?: ((visible: boolean) => void) | undefined;
  /** 给了就由调用方搜：打开时传空字符串，之后每次输入带上关键字 */
  onSearch?: ((keywords: string) => void) | undefined;
  renderItem?: ((item: DropdownOption<V, Item>) => ReactNode) | undefined;
  /** 输入框里显示什么；参数是选中的那一项（在 data 里没找到时是 undefined） */
  renderTitle?: ((selected: DropdownOption<V, Item> | undefined) => ReactNode) | null | undefined;
  /** 当前值不在 data 里时显示什么 */
  renderError?: (() => ReactNode) | undefined;
  /** 没给 renderTitle 时的显示模板，{{value}} 换成选中项的 text；默认 '{{value}}' */
  renderValue?: string | undefined;
  /** 完全自定义输入框那一块 */
  renderPointer?: (() => ReactNode) | undefined;
  noData?: ReactNode;
  /** 本地搜索搜不到时显示什么 */
  searchNull?: (() => ReactNode) | undefined;
  itemLoading?: boolean | undefined;
  disabled?: boolean | undefined;
  /** 选了之后不改自己显示的值（完全跟外部 value 走） */
  noChangeValue?: boolean | undefined;
  /** 选完是否收起，默认收起 */
  selectClose?: boolean | undefined;
  /** 由外部控制是否展开 */
  popupVisible?: boolean | undefined;
  /** 每一项带上 title，悬停看全文 */
  showItemTitle?: ReactNode;
  /** 当前选中项额外加的类名 */
  currentItemClass?: string | undefined;
  /** value 在这里面的项不显示 */
  hiddenValue?: V[] | undefined;
  maxHeight?: number | undefined;
  menuStyle?: CSSProperties | undefined;
  menuClass?: string | undefined;
  children?: ReactNode;
  /** 兼容旧调用。弹层统一挂到 document.body */
  isAppendToBody?: boolean | undefined;
  /** 下拉顶部带搜索框 */
  openSearch?: boolean | undefined;
  dropIcon?: string | undefined;
  /** 点在这些元素（选择器）上时不展开 */
  disabledClickElement?: string | undefined;
  /** 悬停时变主题色 */
  hoverTheme?: boolean | undefined;
  border?: boolean | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  /** 弹层对齐点，默认 ['tl', 'bl'] */
  points?: string[] | undefined;
  /** 弹层偏移，默认 [0, 1] */
  offset?: number[] | undefined;
  name?: string | undefined;
}

interface DropdownState<V> {
  value: V | undefined;
  showMenu: boolean;
  keywords: string;
}

interface SelectOption {
  value: string;
  label?: ReactNode;
  disabled?: boolean;
  title?: string;
  className?: string;
  style?: CSSProperties;
  isDivider?: boolean;
}

const unmatchedKey = '__unmatched__';
const pointerKey = '__pointer__';
const getPopupContainer = () => document.body;

class Dropdown<V = unknown, Item extends DropdownItem<V> = DropdownItem<V>> extends Component<
  DropdownProps<V, Item>,
  DropdownState<V>
> {
  static defaultProps = {
    placeholder: _l('请选择'),
    selectClose: true,
  };

  override state: DropdownState<V> = { value: this.props.defaultValue, showMenu: false, keywords: '' };
  private keepOpenAfterSelection = false;
  private popupCloseCount = 0;

  get open() {
    return !this.props.disabled && (this.props.popupVisible ?? this.state.showMenu);
  }

  override componentDidUpdate(prevProps: DropdownProps<V, Item>, prevState: DropdownState<V>) {
    if (prevProps.value !== undefined && this.props.value === undefined) {
      this.setState({ value: undefined });
    }
    if (prevProps.popupVisible !== this.props.popupVisible && typeof this.props.popupVisible === 'boolean') {
      this.setState({ showMenu: this.props.popupVisible, keywords: '' });
    }
    const wasOpen = !prevProps.disabled && (prevProps.popupVisible ?? prevState.showMenu);
    if (this.open && !wasOpen) this.props.onSearch?.('');
  }

  override componentDidMount() {
    if (this.open) this.props.onSearch?.('');
  }

  handleChange(_event: unknown, item: DropdownOption<V, Item>) {
    if (this.props.disabled || item.disabled || item.isTip) return;
    this.changeValue(item.value);
  }

  private changeValue(value: V | undefined) {
    if (this.props.value === undefined && !this.props.noChangeValue) this.setState({ value });
    this.props.onChange?.(value);
  }

  private handleOpenChange = (open: boolean) => {
    if (!open && this.keepOpenAfterSelection) {
      this.keepOpenAfterSelection = false;
      return;
    }
    if (!open) this.popupCloseCount++;
    if (this.props.popupVisible === undefined) this.setState({ showMenu: open });
    if (!open) this.setState({ keywords: '' });
    this.props.onVisibleChange?.(open);
  };

  private handleSearch = (keywords: string) => {
    // The popup-search wrapper sends an empty query immediately before onOpenChange(false).
    if (keywords === '' && this.keepOpenAfterSelection) return;
    this.setState({ keywords });
    if (keywords) {
      this.props.onSearch?.(keywords.trim());
    } else {
      const closeCount = this.popupCloseCount;
      queueMicrotask(() => {
        if (closeCount === this.popupCloseCount && this.open) this.props.onSearch?.('');
      });
    }
  };

  private getPopupSearchProps(keyToItem: Map<string, DropdownOption<V, Item>>) {
    if (!this.props.openSearch) return {};

    // These props configure the ming-ui popup search, which owns the input above the list.
    const filterOption: NonNullable<SelectProps<string, SelectOption>['filterOption']> = this.props.onSearch
      ? false
      : (input, option) => {
          const query = input.trim().toLowerCase();
          if (!query) return true;
          const item = option && keyToItem.get(option.value);
          const text = typeof item?.text === 'string' ? item.text : (item?.searchText ?? '');
          return text.toLowerCase().includes(query);
        };
    return { showPopupSearch: true, searchValue: this.state.keywords, onSearch: this.handleSearch, filterOption };
  }

  override render() {
    const {
      data = [],
      hiddenValue,
      renderPointer,
      renderTitle,
      renderError,
      renderValue,
      renderItem,
      currentItemClass,
      showItemTitle,
      noData,
      searchNull,
      itemLoading,
      border,
      cancelAble,
      placeholder,
      menuStyle,
      menuClass,
      maxHeight,
      className,
      disabled,
      disabledClickElement,
      hoverTheme,
      dropIcon,
      children,
      style,
      points,
      offset,
    } = this.props;
    const currentValue = this.props.value === undefined ? this.state.value : this.props.value;
    const hiddenValues = hiddenValue && new Set<V | undefined>(hiddenValue);
    const keyToItem = new Map<string, DropdownOption<V, Item>>();
    const options: SelectOption[] = [];
    let selectedKey: string | undefined;
    let selectedItem: DropdownOption<V, Item> | DropdownItem<V> | undefined;
    let optionIndex = 0;

    const addItem = (item: DropdownOption<V, Item>) => {
      const key = `__opt_${optionIndex++}`;
      keyToItem.set(key, item);
      if (!selectedItem && currentValue !== undefined && item.value === currentValue) {
        selectedKey = key;
        selectedItem = item;
      }
      if (hiddenValues?.has(item.value)) return;

      if (item.title) {
        options.push({ value: `${key}_title`, label: item.title, disabled: true, className: 'textTertiary' });
      }
      options.push({
        value: key,
        label: item.text,
        disabled: Boolean(item.disabled || item.isTip),
        className: cx(item.className, item.value === currentValue && currentItemClass),
        ...(showItemTitle ? {} : { title: '' }),
      });
    };

    let separated = false;
    for (const entry of data || []) {
      const group = isGroup(entry);
      const start = options.length;
      if (group) entry.forEach(addItem);
      else addItem(entry);
      if (options.length === start) continue;
      if (start && (group || separated)) {
        options.splice(start, 0, {
          value: `__hr_${start}`,
          disabled: true,
          isDivider: true,
          style: { padding: 0, minHeight: 0, pointerEvents: 'none' },
        });
      }
      separated = group;
    }

    // Some legacy data sources include display-only child items.
    const findChild = (items: readonly DropdownItem<V>[]): DropdownItem<V> | undefined => {
      for (const item of items) {
        if (item.value === currentValue) return item;
        const child = item.children && findChild(item.children);
        if (child) return child;
      }
      return undefined;
    };
    if (!selectedItem && currentValue !== undefined) {
      for (const item of keyToItem.values()) {
        selectedItem = item.children && findChild(item.children);
        if (selectedItem) break;
      }
    }

    const matchedKey = renderPointer
      ? pointerKey
      : (selectedKey ??
        (selectedItem ||
        (currentValue !== undefined && (currentValue !== '' || renderTitle) && (renderTitle || renderError))
          ? unmatchedKey
          : undefined));
    const { keywords } = this.state;

    return (
      <Select
        {...this.getPopupSearchProps(keyToItem)}
        {...(style && { style })}
        {...(menuStyle && { styles: { popup: { root: menuStyle } } })}
        {...((points || offset) && { popupAlign: { ...(points && { points }), ...(offset && { offset }) } })}
        className={cx('ming Dropdown', className, { disabled, 'Dropdown--border': border })}
        disabled={Boolean(disabled)}
        variant={border ? 'outlined' : 'borderless'}
        placeholder={placeholder}
        value={matchedKey ?? null}
        options={options}
        open={this.open}
        onOpenChange={this.handleOpenChange}
        onSelect={(key: string) => {
          const item = keyToItem.get(key);
          if (!item) return;
          this.keepOpenAfterSelection = this.props.selectClose === false;
          this.handleChange(undefined, item);
        }}
        onChange={(key: string | undefined) => {
          if (key !== undefined || disabled) return;
          this.changeValue(undefined);
          if (this.open && this.props.selectClose !== false) this.handleOpenChange(false);
        }}
        onClick={event => event.stopPropagation()}
        onMouseDownCapture={event => {
          if (disabledClickElement && event.target instanceof Element && event.target.closest(disabledClickElement)) {
            event.stopPropagation();
          }
        }}
        allowClear={Boolean(cancelAble)}
        suffix={renderPointer ? null : dropIcon ? <Icon icon={dropIcon} className="textTertiary" /> : undefined}
        getPopupContainer={getPopupContainer}
        popupMatchSelectWidth={!menuStyle?.width}
        classNames={{
          content: 'Dropdown--input',
          placeholder: 'Dropdown--placeholder',
          popup: { root: cx('dropdownTrigger', menuClass) },
        }}
        listHeight={maxHeight || 300}
        loading={Boolean(itemLoading)}
        notFoundContent={
          itemLoading ? (
            <LoadDiv size="small" />
          ) : keywords.trim() ? (
            searchNull ? (
              searchNull()
            ) : (
              _l('暂无搜索结果')
            )
          ) : (
            (noData ?? _l('无数据'))
          )
        }
        optionRender={({ data: option }: { data: SelectOption }) => {
          if (option.isDivider) return <Divider style={{ margin: '4px 0' }} />;
          const item = keyToItem.get(option.value);
          if (!item || item.isTip) return option.label;
          const icon = (item.iconName || item.icon) && <Icon icon={item.iconName || item.icon} hint={item.iconHint} />;
          return (
            <span className="flexRow alignItemsCenter">
              {!item.iconAtEnd && icon}
              <span className={cx('itemText ellipsis', icon && (item.iconAtEnd ? 'mRight8' : 'mLeft8'))}>
                {renderItem ? renderItem(item) : item.text}
              </span>
              {item.iconAtEnd && icon}
            </span>
          );
        }}
        labelRender={() => {
          if (renderPointer) return renderPointer();
          return (
            <span className={cx('value', { hoverColorPrimary: hoverTheme })}>
              {selectedKey === undefined && !selectedItem && renderError
                ? renderError()
                : renderTitle
                  ? renderTitle(selectedKey ? keyToItem.get(selectedKey) : undefined)
                  : renderValue === undefined
                    ? selectedItem?.text
                    : renderValue.replaceAll('{{value}}', () => String(selectedItem?.text ?? ''))}
            </span>
          );
        }}
        popupRender={menu =>
          children ? (
            <>
              {menu}
              {children}
            </>
          ) : (
            menu
          )
        }
      />
    );
  }
}

export default Dropdown;
