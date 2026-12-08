import { Fragment, useState } from 'react';
import { Dropdown } from 'antd';
import type { DropdownProps } from 'antd';
import type { ReactNode } from 'react';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { isEmptyValue } from 'src/utils/control';
import { DropdownOverlay, DropdownPlaceholder } from '../styled';

interface DropdownItem<T> {
  text?: string | undefined;
  value: T;
  icon?: string | undefined;
  iconAtEnd?: boolean | undefined;
  children?: ReactNode;
  className?: string | undefined;
}

interface WrapperProps<T> extends Omit<DropdownProps, 'onChange' | 'getPopupContainer'> {
  border?: boolean | undefined;
  searchable?: boolean | undefined;
  data?: DropdownItem<T>[] | undefined;
  value?: T | T[] | undefined;
  placeholder?: ReactNode;
  renderDisplay?: (value: T) => ReactNode;
  isCheckMode?: boolean | undefined;
  getPopupContainer?: ((triggerNode: HTMLElement) => HTMLElement | null) | undefined;
  onChange(value: T): void;
}

export default function DropdownWrapper<T>(props: WrapperProps<T>) {
  const {
    searchable,
    data = [],
    trigger = ['click'],
    value,
    placeholder,
    renderDisplay,
    isCheckMode,
    onChange,
    ...rest
  } = props;
  const [searchValue, setValue] = useState('');
  const filterData = searchValue ? data.filter(item => item.text!.includes(searchValue)) : data;

  const renderPlaceholder = () => {
    if (isEmptyValue(value)) return <div className="placeholder">{placeholder || _l('请选择')}</div>;
    if (renderDisplay && typeof renderDisplay === 'function') return renderDisplay(value as T);
    return <div className="text">{(data.find(item => item.value === value) || {}).text}</div>;
  };

  const getItem = (item: DropdownItem<T>) => {
    const { text, icon, iconAtEnd, children } = item;
    if (children) return children;
    if (iconAtEnd) {
      return (
        <Fragment>
          <div className="text overflow_ellipsis">{text}</div>
          {icon && <Icon icon={icon} className="Font16" />}
        </Fragment>
      );
    }

    if (isCheckMode) {
      return (
        <Fragment>
          <div className="text overflow_ellipsis">{text}</div>
          {icon && _.includes((value || []) as T[], item.value) && <Icon icon={icon} className="Font16" />}
        </Fragment>
      );
    }

    return (
      <Fragment>
        {icon && <Icon icon={icon} className="Font16" />}
        <div className="text overflow_ellipsis">{text}</div>
      </Fragment>
    );
  };

  return (
    <Dropdown
      trigger={trigger || ['click']}
      {...(rest as Omit<DropdownProps, 'onChange'>)}
      popupRender={() => <DropdownOverlay>
          {searchable && (
            <div className="searchWrap" onClick={e => e.stopPropagation()}>
              <Icon icon="search" className="Font16 textSecondary" />
              <input
                name="dropdown"
                autoComplete="off"
                autoFocus
                value={searchValue}
                placeholder={_l('搜索')}
                onChange={e => {
                  setValue(e.target.value);
                }}
              />
            </div>
          )}
          <div className="dropdownContent">
            {filterData.length > 0 ? (
              filterData.map((item, index) => {
                return (
                  <div
                    key={index}
                    {..._.pick(item, ['style'])}
                    className={`overflow_ellipsis ${item.className || 'item'}`}
                    title={item.text}
                    onClick={() => onChange(item.value)}
                  >
                    {getItem(item)}
                  </div>
                );
              })
            ) : (
              <div className="emptyText">{_l(searchValue ? '暂无搜索结果' : '无内容')}</div>
            )}
          </div>
        </DropdownOverlay>}
    >
      <DropdownPlaceholder>
        {renderPlaceholder()}
        <Icon icon="arrow-down-border" className="Font14 textTertiary" />
      </DropdownPlaceholder>
    </Dropdown>
  );
}
