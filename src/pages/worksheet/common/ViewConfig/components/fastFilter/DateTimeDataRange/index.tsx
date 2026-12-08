import React from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { DATE_TYPE } from '../config';
import RangeDialog from './RangeDialog';

const Wrap = styled.div`
  margin-top: 10px;
  border: 1px solid var(--color-border-tertiary);
  border-radius: var(--radius-sm);
  padding: 5px 10px;
  line-height: 24px;
  &:hover {
    background: var(--color-background-hover);
  }
`;

interface DateTimeRangeProps {
  daterange: (number | string)[];
  dateRangeType?: number | string | undefined;
  showType?: string | undefined;
  onChange?: ((range: (number | string)[]) => void) | undefined;
}

export default function DateTimeRange(props: DateTimeRangeProps) {
  const { daterange } = props;
  const [{ show }, setState] = useSetState({
    show: false,
  });

  return (
    <React.Fragment>
      <div className="title">{_l('预设时间范围选项')}</div>
      <Wrap className="flexRow Hand mTop10" onClick={() => setState({ show: true })}>
        <div className="flex">
          {daterange.length <= 0 ? (
            <span className="textSecondary">{_l('请选择')}</span>
          ) : (
            daterange
              .map(o => {
                return (_.flattenDeep(DATE_TYPE).find(it => it.value == o) || {}).text;
              })
              .join('、')
          )}
        </div>
        <div className="editIcon">
          <Icon icon="hr_edit" className="textSecondary Hand Font16 hoverColorPrimary" />
        </div>
      </Wrap>
      {show && <RangeDialog {...props} daterange={daterange} onClose={() => setState({ show: false })} />}
    </React.Fragment>
  );
}
