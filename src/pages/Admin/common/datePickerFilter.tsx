import type { ComponentProps } from 'react';
import type { Moment } from 'moment';
import { useRef } from 'react';
import moment from 'moment';
import { DatePicker } from 'ming-ui';
import Config from '../config';
import { DatePickerFilterWrap } from './styled';

type DateOption = { id: string; text: string; pastDays?: number | undefined };
type Props = ComponentProps<typeof DatePicker.RangePicker> & {
  dataConfig?: DateOption[] | undefined;
  updateData(value: { startDate?: string; endDate?: string; dateItem?: string }): void;
};

export default (props: Props) => {
  const { updateData, dataConfig, ...rest } = props;
  const $ref = useRef(null);
  const formatDate = (date: Moment) => date.format('YYYY-MM-DD');

  const getDateFilter = (id: string, pastDays?: number) => {
    const today = formatDate(moment());
    const yesterday = formatDate(moment().subtract(1, 'day'));
    const beginOfCurrentMonth = moment().startOf('M');

    switch (id) {
      case 'today':
        return { startDate: today, endDate: today };
      case 'yesterday':
      case 'pastSevenDays':
      case 'pastThirtyDays':
        return {
          startDate: formatDate(moment().subtract(pastDays, 'day')),
          endDate: id === 'yesterday' ? yesterday : today,
        };
      case 'currentWeek':
        return { startDate: formatDate(moment().subtract(7, 'd')), endDate: today };
      case 'currentMonth':
        return { startDate: formatDate(beginOfCurrentMonth), endDate: today };
      case 'prevMonth':
        return {
          startDate: formatDate(moment(beginOfCurrentMonth).subtract(1, 'M')),
          endDate: formatDate(moment(beginOfCurrentMonth).subtract(1, 'day')),
        };
    }
    return undefined;
  };

  const handleClick = (id: string, pastDays?: number) => {
    const data = getDateFilter(id, pastDays);
    updateData({ ...data, dateItem: id });
  };

  return (
    <DatePickerFilterWrap ref={$ref}>
      {((dataConfig || Config.DATE_FILTER) as DateOption[]).map(({ id, text, pastDays }, index) =>
        id === 'custom' ? (
          <DatePicker.RangePicker
            key={index}
            offset={{ left: -533, top: -185 }}
            popupParentNode={() => $ref.current}
            onOk={([start, end]: readonly [Moment | null, Moment | null]) => {
              updateData({ startDate: formatDate(start!), endDate: formatDate(end!), dateItem: id });
            }}
            onClear={() => updateData({ startDate: '', endDate: '' })}
            onSelect={() => {}}
            {...rest}
          >
            <li>{text}</li>
          </DatePicker.RangePicker>
        ) : (
          <li key={id} onClick={() => handleClick(id, pastDays)}>
            {text}
          </li>
        ),
      )}
    </DatePickerFilterWrap>
  );
};
