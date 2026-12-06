import { memo, useEffect, useRef } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { RECORD_COLOR_SHOW_TYPE } from 'worksheet/constants/enum';

const EventContentWrapper = styled.div`
  display: flex;
  align-items: center;
  padding: 0 var(--space-1);
  height: 16px;
  line-height: 16px;
  font-size: var(--font-xs);
  font-weight: 600;
  color: var(--color-text-primary);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  .mark {
    margin-left: 6px;
    opacity: 0.4;
  }
`;

interface CalendarEvent {
  title?: string | undefined;
  extendedProps?: {
    stringColor?: string | undefined;
    backgroundColor?: string | undefined;
    textColor?: string | undefined;
    borderColor?: string | undefined;
    recordColor?: string | undefined;
    mark?: string | undefined;
  } | undefined;
}

const EventContent = (props: { eventArg: { event?: CalendarEvent }; colortype: string }) => {
  const { eventArg, colortype } = props;
  const { event = {} } = eventArg;
  const extendedProps: NonNullable<CalendarEvent['extendedProps']> = _.get(event, 'extendedProps', {});
  const { stringColor, backgroundColor, textColor, borderColor, recordColor, mark = '' } = extendedProps;

  const ref = useRef<HTMLDivElement>(null);

  const style = {
    backgroundColor: colortype !== RECORD_COLOR_SHOW_TYPE.LINE || !recordColor ? backgroundColor : 'transparent',
    color: textColor,
    borderLeft:
      [RECORD_COLOR_SHOW_TYPE.LINE, RECORD_COLOR_SHOW_TYPE.LINE_BG].includes(colortype) && recordColor
        ? `2px solid ${stringColor}`
        : 'none',
  };

  const borderStyle = {
    borderColor,
  };

  // 👇 核心逻辑
  useEffect(() => {
    if (!ref.current) return;

    const parentA = ref.current.closest<HTMLAnchorElement>('a.fc-event');

    if (parentA) {
      Object.assign(parentA.style, borderStyle);
    }
  }, [style]);

  return (
    <EventContentWrapper ref={ref} style={style}>
      {event.title}
      {mark && <span className="mark">{mark}</span>}
    </EventContentWrapper>
  );
};

export default memo(EventContent);
