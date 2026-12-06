import React, { useState } from 'react';
import { useKey, useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog } from 'ming-ui';
import { DATE_TYPE, DATE_TYPE_ALL, DATE_TYPE_FUTURE, DATE_TYPE_PASS } from '../config';
import { getDefaultDateRange, getShowtypeByDateRangeType } from '../util';

const Wrap = styled.div``;

type RangeValue = string | number;
type SerializedRange = { daterange: string };
type RangeDialogProps = {
  onClose: () => void;
  showType?: string | number | undefined;
  dateRangeType?: string | number | undefined;
  daterange: RangeValue[];
  // The parent retains the older array annotation. This dialog calls it with a settings patch.
  onChange?: ((range: SerializedRange) => void) | ((range: RangeValue[]) => void) | undefined;
};

export default function (props: RangeDialogProps) {
  const { onClose, showType, dateRangeType, onChange = () => {} } = props;

  const [{ daterange }, setState] = useSetState({
    daterange: props.daterange,
  });
  const [startIndex, setStartIndex] = useState<number | null>(null);

  const defaultRange = getDefaultDateRange(
    dateRangeType === 0 || !dateRangeType ? showType : getShowtypeByDateRangeType(dateRangeType),
  );
  let isAllRange = daterange.length >= defaultRange.length;

  useKey(
    'Shift',
    () => {
      setStartIndex(null); // 当释放 Shift 键时，重置起始索引
    },
    { event: 'keyup' },
    [],
  );
  return (
    <Dialog
      visible
      title={<span className="Bold">{_l('选择动态时间范围')}</span>}
      width={860}
      onCancel={onClose}
      className="subListSortDialog"
      onOk={() => {
        (onChange as (range: SerializedRange) => void)({ daterange: JSON.stringify(daterange) });
        onClose();
      }}
    >
      <Wrap className="h100">
        <React.Fragment key={'all'}>
          <Checkbox
            className="checkBox mBottom10 InlineBlock"
            text={_l('全选')}
            checked={isAllRange}
            onClick={() => {
              let newValue = daterange;
              newValue = !isAllRange ? defaultRange : [];
              setState({ daterange: newValue });
            }}
          />
          <span
            className={cx(
              ' mLeft20 TxtTop',
              DATE_TYPE_PASS.filter(o => defaultRange.includes(o)).length > 0
                ? 'Hand colorPrimary'
                : 'textDisabled disabledBtn',
            )}
            onClick={() => {
              setState({ daterange: DATE_TYPE_PASS.filter(o => defaultRange.includes(o)) });
            }}
          >
            {_l('选择所有过去时间')}
          </span>
          <span
            className={cx(
              'mLeft20 TxtTop',
              DATE_TYPE_FUTURE.filter(o => defaultRange.includes(o)).length > 0
                ? 'Hand colorPrimary'
                : 'textDisabled disabledBtn',
            )}
            onClick={() => {
              setState({ daterange: DATE_TYPE_FUTURE.filter(o => defaultRange.includes(o)) });
            }}
          >
            {_l('选择所有将来时间')}
          </span>
        </React.Fragment>
        <div className="flexRow">
          {DATE_TYPE.map((it, i) => {
            // const aa = it.filter(o => defaultRange.includes(o.value));
            // if (aa.length <= 0) return '';
            return (
              <div className="flex" key={`${i}_rangeC`}>
                {it.map((item, index) => {
                  // if (!defaultRange.includes(item.value)) return '';
                  return (
                    <React.Fragment key={index}>
                      <Checkbox
                        className="checkBox mBottom10 noSelect"
                        text={item.text}
                        disabled={!defaultRange.includes(item.value)}
                        key={`${i}_rangeItem`}
                        checked={(isAllRange || daterange.includes(item.value)) && defaultRange.includes(item.value)}
                        onClick={(_a, _s, event) => {
                          if (event.shiftKey && startIndex !== null) {
                            // 计算选中范围
                            function sliceBetweenValues(arr: number[], startValue: number, endValue: number) {
                              const startIndex = _.findIndex(arr, value => value === startValue);
                              const endIndex = _.findLastIndex(arr, value => value === endValue);
                              return arr.slice(startIndex, endIndex + 1);
                            }

                            const newList = sliceBetweenValues(DATE_TYPE_ALL, startIndex, item.value);
                            setState({
                              daterange: _.uniq([...daterange, ...newList].filter(o => defaultRange.includes(o as number))),
                            });
                            setStartIndex(null); // 重置起始索引
                          } else {
                            setStartIndex(item.value);
                            let newValue = daterange;

                            if (newValue.includes(item.value)) {
                              newValue = newValue.filter(o => o !== item.value);
                            } else {
                              newValue = newValue.concat(item.value);
                            }

                            setState({ daterange: newValue });
                          }
                        }}
                      />
                    </React.Fragment>
                  );
                })}
              </div>
            );
          })}
        </div>
      </Wrap>
    </Dialog>
  );
}
