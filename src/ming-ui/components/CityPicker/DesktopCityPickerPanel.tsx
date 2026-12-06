import { Fragment } from 'react';
import type { Ref } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';

const CascaderSelectWrap = styled.div`
  background: var(--color-background-card);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-xl);
  padding: 6px 0;
  z-index: 11;
  height: 211px;
  width: fit-content;
  .CascaderSelectWrap-List {
    height: 100%;
    overflow-y: scroll;
    width: 140px;
    border-right: 1px solid var(--color-background-secondary);
    &:last-child {
      border-right: none;
    }
    &::-webkit-scrollbar {
      width: 0;
    }
    &-Item {
      cursor: pointer;
      min-height: 32px;
      padding: 0 6px 0 var(--space-3);
      justify-content: space-between;
      &:hover {
        background: var(--color-background-hover);
      }
      &.active {
        background: var(--color-primary-transparent);
      }
    }
  }
`;

const CascaderSearchSelectWrap = styled.ul`
  width: 420px;
  height: 211px;
  overflow-y: scroll;
  padding: 6px 0;
  background: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  z-index: 11;
  li {
    min-height: 32px;
    cursor: pointer;
    padding: 0 var(--space-3);
    flex-wrap: wrap;
    &:hover {
      background: var(--color-overlay-ink-6);
    }
    &.active {
      background: var(--color-primary-transparent);
    }
    .CityPicker-Search-Highline {
      background: unset;
      color: var(--color-primary-text);
    }
  }
`;

type City = { id: string; name: string; path?: string; last?: boolean | undefined };
type Props = {
  popupRef: Ref<HTMLDivElement>;
  search: string | undefined;
  searchSelect: City | undefined;
  data: (City | City[])[];
  select: City[];
  level: number;
  loadingId: boolean | string;
  callback: (items: City[], level: number) => void;
  onChangeVisible: (visible: boolean) => void;
  handleClose: (items: City[]) => void;
  handleClick: (item: City, level: number) => void;
  particularlyCity: string[];
};

export default function DesktopCityPickerPanel({
  popupRef,
  search,
  searchSelect,
  data,
  select,
  level,
  loadingId,
  callback,
  onChangeVisible,
  handleClose,
  handleClick,
  particularlyCity,
}: Props) {
  const renderLabel = (path: string) => {
    const keyword = search?.trim() ?? '';
    const searchReg = new RegExp(keyword, 'gi');
    const pathArray = path.replace(searchReg, `$${keyword}$`).split('$');

    return pathArray.map((text, i) => {
      return (
        <Fragment key={i}>
          {searchReg.test(text) ? <span className="CityPicker-Search-Highline">{text}</span> : text}
        </Fragment>
      );
    });
  };

  return (
    <div id="CascaderSelect-Ming" className="CityPicker" ref={popupRef}>
      {search ? (
        <CascaderSearchSelectWrap>
          {data.map(item => {
            if (Array.isArray(item) || !item.path) return null;
            const path = item.path;

            return (
              <li
                className={cx('valignWrapper CascaderSelectWrap-List-Item', {
                  active: searchSelect?.id === item.id,
                })}
                key={`CascaderSearchSelectWrap-List-Item-${item.id}`}
                title={path}
                onClick={e => {
                  e.stopPropagation();
                  callback([item], path.split('/').length);
                  onChangeVisible(false);
                  handleClose([item]);
                }}
              >
                {renderLabel(path)}
              </li>
            );
          })}
        </CascaderSearchSelectWrap>
      ) : (
        <CascaderSelectWrap className="CascaderSelectWrap flexRow">
          {data &&
            data.map((list, index) => {
              if (!Array.isArray(list) || list.length === 0) return null;

              const levelIndex = index + 1;

              return (
                <ul key={index} className="CascaderSelectWrap-List">
                  {list.map(item => {
                    return (
                      <li
                        className={cx('CascaderSelectWrap-List-Item Hand valignWrapper', {
                          active: select.find(l => l.id === item.id),
                        })}
                        key={`CascaderSelectWrap-List-Item-${item.id}`}
                        title={item.name}
                        onClick={e => {
                          e.stopPropagation();
                          handleClick(
                            {
                              ...item,
                              last: level === 2 && particularlyCity.includes(item.id) ? true : item.last,
                            },
                            levelIndex,
                          );
                        }}
                      >
                        <span className="flex ellipsis">{item.name}</span>
                        {!item.last &&
                          levelIndex !== level &&
                          (level === 2 ? !particularlyCity.includes(item.id) : true) &&
                          (loadingId === item.id ? (
                            <LoadDiv size="small" />
                          ) : (
                            <Icon icon="arrow-right-tip" className="textTertiary" />
                          ))}
                      </li>
                    );
                  })}
                </ul>
              );
            })}
        </CascaderSelectWrap>
      )}
    </div>
  );
}
