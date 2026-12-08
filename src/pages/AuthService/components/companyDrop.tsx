import type { AccountWarning } from './Inputs/Account';
import { useEffect } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dropdown, Icon } from 'ming-ui';
import { browserIsMobile } from 'src/utils/common';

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

type ExtraData = Record<string, string | (string | undefined)[] | undefined>;
type CompanyField = { id?: string | undefined; multiple?: number | undefined; options?: { id: string; name: string }[] | undefined };
type Props = {
  info?: CompanyField | undefined;
  extraDatas?: ExtraData | undefined;
  extraList?: { id: string; type?: number; name?: string }[] | undefined;
  warnList?: AccountWarning[] | undefined;
  updateCompany?: ((value: { extraDatas: ExtraData }) => void) | ((value: { extraDatas?: Record<string, string> }) => void);
  updateState?: ((value: { warnList: AccountWarning[] }) => void) | undefined;
  onVisibleChange?: ((visible: boolean) => void) | undefined;
};

function Drop(props: Props) {
  const { updateCompany: publishCompany = () => {}, updateState = () => {}, info = {} } = props;
  // The register form's state also accepts the selected option arrays from this picker.
  const updateCompany = publishCompany as (value: { extraDatas: ExtraData }) => void;
  const openSearch = !browserIsMobile();
  const [{ dropDownVisible, extraDatas, warnList }, setState] = useSetState<{ dropDownVisible: boolean; extraDatas: ExtraData | undefined; warnList: AccountWarning[] | undefined }>({
    dropDownVisible: false,
    extraDatas: {},
    warnList: [],
  });

  useEffect(() => {
    setState({
      extraDatas: props.extraDatas,
      warnList: props.warnList,
    });
  }, [props, setState]);

  return (
    <WrapCon>
      <Dropdown
        selectClose={info.multiple !== 1}
        cancelAble={info.multiple === 1}
        showItemTitle
        openSearch={openSearch}
        menuClass={''}
        value={(
          !_.get(extraDatas, `${info.id}`) || _.get(extraDatas, `${info.id}`)!.length <= 0
            ? undefined
            : _.get(extraDatas, `${info.id}`)
        ) as unknown as string | undefined}
        className={'w100 controlDropdown flexRow alignItemsCenter'}
        onChange={value => {
          if (info.multiple === 1 && (_.get(extraDatas, `${info.id}`) || []).includes(value!)) return;
          updateState({
            warnList: _.filter(warnList, it => it.tipDom !== `.${info.id}`),
          });
          updateCompany({
            extraDatas: {
              ...extraDatas,
              [info.id!]: info.multiple === 1 ? [...(_.get(extraDatas, `${info.id}`) || []), value] : [value],
            },
          });
        }}
        data={(info.options || []).map(o => {
          return { value: o.id, text: o.name };
        })}
        renderItem={item => {
          const isCur = info.multiple === 1 && (_.get(extraDatas, `${info.id}`) || []).includes(item.value!);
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
          let ids = (_.get(extraDatas, `${info.id}`) || []) as (string | undefined)[];

          if (info.multiple === 1) {
            return (
              <div className="">
                {ids.map((it, index) => {
                  return (
                    <div key={index} className="itemT InlineBlock">
                      {(info.options!.find(a => it === a.id) || {} as { name?: string }).name}
                      <Icon
                        icon={'close'}
                        className="Hand mLeft3"
                        onClick={e => {
                          e.stopPropagation();
                          let data = ((_.get(extraDatas, `${info.id}`) || []) as (string | undefined)[]).filter(a => a !== it);
                          updateCompany({
                            extraDatas: {
                              ...extraDatas,
                              [info.id!]: data,
                            },
                          });
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            );
          }

          let id = ids[0];
          return (
            <span
              className=""
              dangerouslySetInnerHTML={{
                __html: (info.options!.find(a => a.id === id) || {} as { name?: string }).name!,
              }}
            />
          );
        }}
        {...(info.multiple === 1
          ? {
              placeholder: _l('请选择'),
              popupVisible: dropDownVisible,
              onVisibleChange: visible => setState({ dropDownVisible: visible }),
            }
          : {})}
      />
    </WrapCon>
  );
}

export default Drop;
