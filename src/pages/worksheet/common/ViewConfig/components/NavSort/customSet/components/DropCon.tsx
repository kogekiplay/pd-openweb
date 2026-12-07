type DropRecord = string | ControlOption | RecordRow;
interface DropProps { controlInfo: any; currentList?: any[] | undefined; onChange: (...args: any[]) => void; [key: string]: any }
import type { ControlOption, RecordRow } from 'src/utils/controlTypes';
import { useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import { isSameType } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { renderText as renderCellText } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import Option from './Options';

const Wrap = styled.div`
  .customInput {
    width: 100%;
    height: 36px;
    line-height: 36px;
    background: var(--color-overlay-paper-4);
    border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
    opacity: 1;
    border: 1px solid var(--color-primary);
    padding: 0 var(--space-3);
  }
  .cover {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    right: 0;
    z-index: 100;
  }
`;
const WrapS = styled.div`
  .dropScrollView {
    width: 430px;
    min-height: 100px;
    max-height: 300px;
    padding: 5px 0;
    border-radius: var(--radius-sm);
    background: var(--color-background-primary);
    z-index: 11;
    box-shadow: var(--shadow-lg);
    .recordItem {
      cursor: pointer;
      height: 36px;
      line-height: 36px;
      vertical-align: middle;
      box-sizing: border-box;
      width: 100%;
      padding: 0 var(--space-3);
      &:hover {
        background: var(--color-background-hover);
      }
      &.isCur {
        background: var(--color-primary-transparent);
      }
    }
  }
`;

const TxtCenter = styled.div`
  min-height: 100px;
  text-align: center;
  padding-top: 30px;
`;
let Ajax: ApiResult | null = null;

export default function (props: DropProps) {
  const trigger = useRef(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { controlInfo, onChange, currentList = [] } = props;
  const [{ list, pageIndex, keyWords, controls, count, loading, showMenu }, setState] = useSetState({
    list: [] as DropRecord[],
    pageIndex: 1,
    keyWords: '',
    controls: [] as FormControl[], //字段信息
    count: 0,
    loading: true,
    showMenu: true,
  });
  useEffect(() => {
    getColumns({});
  }, []);

  const getColumns = ({ pageIndex = 1, keyWords = '' }) => {
    setState({
      loading: true,
    });
    if (isSameType([9, 10, 11], controlInfo)) {
      setState({
        list: controlInfo.options
          .filter((o: ControlOption) => !o.isDeleted)
          .filter((o: ControlOption) => o.value!.toLowerCase().indexOf(keyWords.toLowerCase()) >= 0),
        loading: false,
        count: controlInfo.options.length,
      });
    } else if (isSameType([28], controlInfo)) {
      const list = Array.from(
        { length: parseInt(_.get(controlInfo, ['advancedSetting', 'max']) || '1', 10) },
        (_, index) => JSON.stringify(index + 1),
      );
      const newlist = list.filter(o => o.toLowerCase().indexOf(keyWords.toLowerCase()) >= 0);
      setState({
        list: newlist,
        loading: false,
        count: list.length,
      });
    } else if (controlInfo.type === 29) {
      const worksheetId = controlInfo.dataSource;
      const args = {
        worksheetId,
        viewId: controlInfo.viewId,
        searchType: 1,
        pageSize: 50,
        pageIndex,
        status: 1,
        keyWords,
        isGetWorksheet: true,
        getType: 7,
        filterControls: [],
      };

      if (Ajax) {
        Ajax.abort();
      }

      Ajax = sheetAjax.getFilterRows(args);
      Ajax.then(res => {
        setState({
          list: pageIndex > 1 ? list.concat(res.data) : res.data,
          pageIndex,
          controls: res.template ? res.template.controls : [],
          count: res.count,
          loading: false,
        });
      });
    }
  };

  const renderItemCon = (record: DropRecord) => {
    if (isSameType([9, 10, 11], controlInfo)) {
      return <Option controlInfo={props.controlInfo} item={(record as ControlOption).key} />;
    }

    if (isSameType([28], controlInfo)) {
      return <span className="flex">{_l('%0 级', parseInt(record as string, 10))}</span>;
    }

    if (29 === controlInfo.type) {
      const control = controls.find((o: FormControl) => o.attribute === 1);
      return renderCellText({ ...control, value: (record as RecordRow)[control!.controlId!] }) || _l('未命名');
    }
  };

  return (
    <Wrap className="flexColumn">
      <Trigger
        ref={trigger}
        popup={
          <WrapS>
            <ScrollView
              className="flex dropScrollView"
              onScrollEnd={() => {
                if (!loading && list.length < count) {
                  getColumns({ pageIndex: pageIndex + 1, keyWords: keyWords });
                }
              }}
            >
              {!list.length && keyWords && !loading && (
                <TxtCenter style={{ color: 'var(--color-text-tertiary)' }}>{_l('无匹配结果')}</TxtCenter>
              )}
              {!list.length && !keyWords && !loading && (
                <TxtCenter style={{ color: 'var(--color-text-tertiary)' }}>
                  <i className="icon Icon icon-ic-line Font56 textDisabled mTop20"></i>
                  <div className="mTop10">{_l('暂无数据')}</div>
                </TxtCenter>
              )}
              {!!list.length && (
                <div className="pTop6 pBottom6">
                  {list.map((record, index) => {
                    const ids = isSameType([9, 10, 11, 28], controlInfo)
                      ? currentList
                      : currentList.map((it: RecordRow) => it.rowid);
                    const isHas = ids.includes(
                      isSameType([9, 10, 11], controlInfo)
                        ? (record as ControlOption).key
                        : isSameType([28], controlInfo)
                          ? record
                          : (record as RecordRow).rowid,
                    );
                    return (
                      <div
                        key={index}
                        className={cx('recordItem flexRow alignItemsCenter', {
                          isCur: isHas,
                        })}
                        onClick={() => {
                          if (isHas) {
                            // onDelete(record);
                          } else {
                            onChange(record);
                          }
                        }}
                      >
                        <div className="flex WordBreak overflow_ellipsis">{renderItemCon(record)}</div>
                        {isHas && <Icon className="colorPrimary Font18" icon="ok" />}
                      </div>
                    );
                  })}
                </div>
              )}
              {loading && (
                <div className="loadingCon">
                  <LoadDiv />
                </div>
              )}
            </ScrollView>
          </WrapS>
        }
        popupClassName={cx('dropdownTrigger')}
        action={['focus']}
        popupVisible={showMenu}
        onPopupVisibleChange={() => {
          // setState({
          //   showMenu,
          // });
          // !showMenu && onChange();
        }}
        popupAlign={{
          points: ['tl', 'bl'],
          offset: [0, 1],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
      >
        <div className="w100 Height36">
          {showMenu && (
            <div
              className="cover"
              onClick={() => {
                setState({ showMenu: false });
                onChange();
              }}
            ></div>
          )}
          <input
            name="dropCon"
            autoComplete="off"
            type="text"
            className="customInput"
            ref={inputRef}
            onFocus={() => {
              setState({ showMenu: true });
            }}
            autoFocus
            onChange={_.debounce(() => {
              getColumns({ pageIndex: 1, keyWords: inputRef.current!.value.trim() });
            }, 500)}
          />
        </div>
      </Trigger>
    </Wrap>
  );
}
