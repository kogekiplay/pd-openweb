import { Fragment } from 'react';
import { arrayOf, func, number, shape } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const Item = styled.div`
  padding: var(--space-2) 0;
  .icon-done {
    color: var(--color-primary-text);
  }
`;

interface DateOption {
  text: string;
  value: number;
}

interface DateTimeListProps {
  date: DateOption[][];
  dateRange?: number | undefined;
  onSelectOptionDate: (value: number) => void;
}

export default function DateTimeList(props: DateTimeListProps) {
  const { date, dateRange, onSelectOptionDate } = props;

  const renderItem = (date: DateOption[]) => {
    return date.map((o, i) => (
      <Item className="flexRow valignWrapper pLeft15 pRight15 controlName" key={i}>
        <div
          key={o.value}
          className="flex ellipsis Font14"
          onClick={() => {
            onSelectOptionDate(o.value);
          }}
        >
          {o.text}
        </div>
        {dateRange === o.value && <Icon className="Font20" icon="done" />}
      </Item>
    ));
  };

  return (
    <div>
      {date.map((item, index: number) => (
        <Fragment key={index}>
          {renderItem(item)}
          {index !== date.length - 1 && (
            <div className="mTop10 mBottom10" style={{ borderTop: '1px solid var(--color-border-secondary)' }}></div>
          )}
        </Fragment>
      ))}
    </div>
  );
}

DateTimeList.propTypes = {
  date: arrayOf(arrayOf(shape({}))),
  dateRange: number,
  onSelectOptionDate: func,
};
