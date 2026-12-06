import type { CSSProperties } from 'react';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';

const TimeZone = styled.div`
  font-family: Arial Narrow;
  font-size: var(--font-xs);
  position: absolute;
  top: 0;
  bottom: 0;
  right: 4px;
  display: flex;
  align-items: center;
  padding-left: var(--space-1);
  border-left: 1px solid var(--color-border-tertiary);
  color: var(--color-text-tertiary);
  background: var(--color-background-primary);
`;

const getTimeZoneText = (timeZone: number) => {
  const isInteger = Number.isInteger(timeZone / 60);
  const utcTag = isInteger ? 'UTC' : '';
  const symbol = timeZone > 0 ? '+' : timeZone < 0 ? '-' : '';
  const num = timeZone
    ? isInteger
      ? Math.abs(timeZone / 60)
      : String(Math.floor(Math.abs(timeZone / 60))).padStart(2, '0')
    : '';
  const extra = !isInteger ? Math.abs(timeZone) % 60 : '';

  return utcTag + symbol + num + extra;
};

export default function TimeZoneTag(props: { appId?: string | undefined; position?: CSSProperties | undefined; displayFixedValue?: boolean | undefined }) {
  const { appId, position = {}, displayFixedValue } = props;

  const appTimeZone = window[`timeZone_${appId}`];

  if (
    _.isUndefined(appTimeZone) ||
    (md.global.Account.timeZone === 1 ? moment().utcOffset() : md.global.Account.timeZone) ===
      (appTimeZone === 1 ? moment().utcOffset() : appTimeZone)
  ) {
    return '';
  }

  return (
    <TimeZone className="timeZoneTag" style={position}>
      {getTimeZoneText(displayFixedValue ? md.global.Config.DefaultTimeZone : appTimeZone)}
    </TimeZone>
  );
}
