import React from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Menu, MenuItem } from 'ming-ui';

type DropdownColumn = { value?: any; text?: string; filterValue?: string; element?: import('react').ReactNode; onClick?: (value: any, index: number) => void };

const ColumnListWrap = styled.div`
  position: absolute;
  width: 100%;
  background: var(--color-background-primary);
  z-index: 1;
  box-shadow: var(--shadow-lg);
  .header.search {
    padding: 0 var(--space-5);
    border-bottom: 1px solid var(--color-border-primary);
    .icon {
      color: var(--color-text-secondary);
      font-size: var(--font-xl);
      margin: 10px 0;
    }
    .searchInput {
      height: 36px;
      border: none;
      &.active {
        border-color: var(--color-border-tertiary);
      }
      &::placeholder {
        color: var(--color-text-disabled);
      }
    }
  }
  .body.columnlistCon {
    position: relative;
    .columnlist {
      overflow-y: auto;
      overflow-x: hidden;
      max-height: 300px;
      width: 100%;
      border-radius: 0 0 var(--radius-sm) var(--radius-sm);
      &.ming.Menu {
        box-shadow: none;
        position: relative;
      }
      li.Item .Item-content:hover {
        .controlItem {
          .controlIcon,
          .controlValue {
            color: var(--color-white);
          }
        }
      }
      .controlItem {
        font-size: var(--font-md);
        .controlIcon {
          font-size: var(--font-lg);
          color: var(--color-text-tertiary);
          margin-right: var(--space-3);
        }
        .controlName {
          margin-right: var(--space-3);
        }
        .controlValue {
          color: var(--color-text-tertiary);
        }
      }
      .MenuItem:hover {
        .controlTextValue {
          color: var(--color-on-app-paper-80);
        }
      }
    }
    .emptyText {
      color: var(--color-text-tertiary);
      margin: 10px;
      font-size: var(--font-sm);
    }
  }
  .controlTextValue {
    margin-left: 10px;
    color: var(--color-text-tertiary);
  }
`;

export interface ColumnListDropdownState {
  keywords: string;
}

export default class ColumnListDropdown extends React.Component<any, ColumnListDropdownState> {
  static override propTypes = {
    visible: PropTypes.bool,
    showSearch: PropTypes.bool,
    list: PropTypes.arrayOf(
      PropTypes.shape({
        value: PropTypes.string,
        text: PropTypes.string,
        filterValue: PropTypes.string,
        element: PropTypes.element,
        onClick: PropTypes.func,
      }),
    ),
    onClickAway: PropTypes.func,
    onClickAwayExceptions: PropTypes.array,
    emptyText: PropTypes.string,
  };
  static defaultProps = {
    visible: false,
    showSearch: false,
    list: [],
    onClickAway: () => {},
    onClickAwayExceptions: [],
  };
  declare wrapRef: HTMLDivElement | null | undefined;

  constructor(props: ColumnListDropdown['props']) {
    super(props);
    this.state = {
      keywords: '',
    };
  }
  override render() {
    const { visible, onClickAway, onClickAwayExceptions, emptyText, showSearch } = this.props;
    let { list } = this.props;
    const { keywords } = this.state;

    if (!visible) {
      return null;
    }

    if (showSearch && keywords) {
      list = list.filter(
        (column: DropdownColumn) =>
          (column.filterValue || column.text || '').search(
            new RegExp(keywords.trim().replace(/([,.+?:()*[\]^$|{}\\-])/g, '\\$1'), 'i'),
          ) !== -1,
      );
    }

    return (
      <ColumnListWrap
        ref={(con: HTMLDivElement | null) => {
          this.wrapRef = con;
        }}
        className="columnListDropdown"
      >
        {showSearch && (
          <div className="header search flexRow">
            <i className="icon icon-search"></i>
            <input
              name="columnListDropdown"
              autoComplete="off"
              type="text"
              className="searchInput"
              placeholder={_l('搜索字段')}
              value={keywords}
              onChange={e => {
                this.setState({
                  keywords: e.target.value,
                });
              }}
            />
          </div>
        )}
        <div className="body columnlistCon">
          <Menu
            className="columnlist"
            onClickAwayExceptions={[this.wrapRef, ...onClickAwayExceptions].filter(Boolean)}
            onClickAway={onClickAway}
          >
            {list.length ? (
              list.map((column: DropdownColumn, i: number) => (
                <MenuItem
                  key={i}
                  onClick={() => {
                    if (_.isFunction(column.onClick)) {
                      column.onClick(column.value, i);
                    }
                  }}
                >
                  {column.text || column.element}
                </MenuItem>
              ))
            ) : (
              <p className="emptyText">
                {showSearch && keywords ? _l('无数据') : emptyText || _l('没有可用字段控件，请先在字段配置区进行配置')}
              </p>
            )}
          </Menu>
        </div>
      </ColumnListWrap>
    );
  }
}
