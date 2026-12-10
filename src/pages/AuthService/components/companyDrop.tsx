import { useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dropdown, Icon } from 'ming-ui';
import { browserIsMobile } from 'src/utils/common';
import type { AccountWarning } from './Inputs/Account';

const WrapCon = styled.div`
  .controlDropdown {
    height: auto;
    .itemT {
      background: var(--color-background-secondary);
      border-radius: var(--radius-sm);
      padding: 3px var(--space-2) 3px 10px;
      border: 1px solid var(--color-border-secondary);
      line-height: 20px;
      i {
        color: var(--color-text-tertiary);
        &:hover {
          color: var(--color-text-secondary);
        }
      }
    }
    span.itemSpan {
      color: var(--color-text-title) !important;
      font-size: var(--font-md);
    }
    .ming.Item .Item-content:not(.disabled):hover {
      span.itemSpan {
        color: var(--color-text-inverse) !important;
        font-size: var(--font-md);
      }
    }
    .Dropdown--border,
    .dropdownTrigger .Dropdown--border {
      height: auto !important;
    }
    .Dropdown--input {
      height: auto !important;
      min-height: 48px;
      padding: var(--space-1) !important;
      .Dropdown--placeholder {
        line-height: 40px !important;
      }
      .icon-arrow-down-border {
        line-height: 40px !important;
      }
      .value {
        line-height: 40px !important;
        display: flex !important;
        & > div {
          flex: 1 !important;
          display: flex !important;
          flex-flow: row wrap !important;
          gap: 5px;
        }
      }
    }
  }
`;

export type CompanyExtraData = Record<string, string | string[] | undefined>;
type CompanyField = {
  id?: string | undefined;
  multiple?: number | undefined;
  options?: { id: string; name: string }[] | undefined;
};
type Props = {
  info?: CompanyField | undefined;
  extraDatas?: CompanyExtraData | undefined;
  extraList?: { id: string; type?: number; name?: string }[] | undefined;
  warnList?: AccountWarning[] | undefined;
  updateCompany?: (value: { extraDatas: CompanyExtraData }) => void;
  updateState?: ((value: { warnList: AccountWarning[] }) => void) | undefined;
  onVisibleChange?: ((visible: boolean) => void) | undefined;
};

function Drop(props: Props) {
  const { updateCompany = () => {}, updateState = () => {}, info = {}, extraDatas, warnList } = props;
  const openSearch = !browserIsMobile();
  const [dropDownVisible, setDropDownVisible] = useState(false);
  const fieldId = info.id;
  const selected = fieldId === undefined ? undefined : extraDatas?.[fieldId];
  const options = info.options ?? [];
  const ids = Array.isArray(selected) ? selected.filter(id => options.some(option => option.id === id)) : [];

  function saveSelection(next: string[]) {
    if (fieldId === undefined) return;
    const fields = { ...extraDatas };
    if (next.length) fields[fieldId] = next;
    else delete fields[fieldId];
    updateCompany({ extraDatas: fields });
  }

  return (
    <WrapCon>
      <Dropdown<string | string[]>
        selectClose={info.multiple !== 1}
        cancelAble={info.multiple === 1}
        showItemTitle
        openSearch={openSearch}
        menuClass={''}
        value={ids.length ? ids : undefined}
        className={'w100 controlDropdown flexRow alignItemsCenter'}
        onChange={value => {
          if (typeof value === 'string' && info.multiple === 1 && ids.includes(value)) return;
          updateState({
            warnList: _.filter(warnList, it => it.tipDom !== `.${info.id}`),
          });
          if (value === undefined) {
            saveSelection([]);
          } else if (typeof value === 'string') {
            saveSelection(info.multiple === 1 ? [...ids, value] : [value]);
          }
        }}
        data={options.map(o => {
          return { value: o.id, text: o.name };
        })}
        renderItem={item => {
          const isCur = info.multiple === 1 && typeof item.value === 'string' && ids.includes(item.value);
          return (
            <div
              className={cx('itemText liBox flexRow alignItemsCenter', {
                isCur,
              })}
            >
              <span
                className="flex itemSpan Font15"
                dangerouslySetInnerHTML={{
                  __html: item.text as string,
                }}
              />
              {isCur && <Icon icon="done" className="Relative colorPrimary Font18" style={{ left: 0 }} />}
            </div>
          );
        }}
        isAppendToBody
        onVisibleChange={props.onVisibleChange}
        renderTitle={() => {
          if (info.multiple === 1) {
            return (
              <div className="">
                {ids.map(it => {
                  return (
                    <div key={it} className="itemT InlineBlock">
                      {options.find(a => it === a.id)?.name}
                      <Icon
                        icon={'close'}
                        className="Hand mLeft3"
                        onClick={e => {
                          e.stopPropagation();
                          saveSelection(ids.filter(a => a !== it));
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            );
          }

          const id = ids[0];
          return (
            <span
              className=""
              dangerouslySetInnerHTML={{
                __html: options.find(a => a.id === id)?.name ?? '',
              }}
            />
          );
        }}
        {...(info.multiple === 1
          ? {
              placeholder: _l('请选择'),
              popupVisible: dropDownVisible,
              onVisibleChange: setDropDownVisible,
            }
          : {})}
      />
    </WrapCon>
  );
}

export default Drop;
