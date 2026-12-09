import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { ConfigProvider, Rate } from 'antd';
import styled from 'styled-components';
import Icon from './Icon';

type SelectionEvent = MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>;

interface ScoreProps {
  type?: string | undefined;
  foregroundColor?: string | undefined;
  backgroundColor?: string | undefined;
  count?: number | undefined;
  score?: number | undefined;
  disabled?: boolean | undefined;
  hideTip?: boolean | undefined;
  defaultIcon?: string | undefined;
  callback?: ((index: number, event: SelectionEvent) => void) | undefined;
  hover?: ((index: number, event: MouseEvent) => string | false | void) | undefined;
}

const LineRate = styled(Rate)`
  display: flex;
  .ant-rate-star {
    flex: 1;
    margin-inline-end: 2px;
  }
  .ant-rate-star:last-child {
    margin-inline-end: 0;
  }
  .LineScore-item {
    display: block;
    height: 5px;
    background: currentColor;
  }
`;

export default function Score({
  type = 'line',
  foregroundColor = 'var(--color-primary)',
  backgroundColor = 'var(--color-border-secondary)',
  count = 5,
  score = 0,
  disabled = false,
  hideTip,
  defaultIcon = 'task_custom_starred',
  callback,
  hover,
}: ScoreProps) {
  const [value, setValue] = useState(score);
  const [hoverColor, setHoverColor] = useState<string | undefined>();
  const eventRef = useRef<SelectionEvent | undefined>(undefined);
  useEffect(() => setValue(score), [score]);
  const isLine = type === 'line';
  const Rating = isLine ? LineRate : Rate;
  const captureEvent = (event: SelectionEvent) => {
    eventRef.current = event;
  };
  return (
    <div
      className="Score-wrapper"
      onClickCapture={disabled ? undefined : captureEvent}
      onKeyDownCapture={disabled ? undefined : captureEvent}
      onClick={
        disabled
          ? undefined
          : event => {
              event.stopPropagation();
              eventRef.current = undefined;
            }
      }
      onKeyDown={() => {
        eventRef.current = undefined;
      }}
    >
      <ConfigProvider
        theme={{ components: { Rate: { starColor: hoverColor ?? foregroundColor, starBg: backgroundColor } } }}
      >
        <Rating
          count={count}
          value={value}
          disabled={disabled}
          allowClear
          {...(disabled || hideTip ? {} : { tooltips: Array.from({ length: count }, (_, i) => String(i + 1)) })}
          character={({ index = 0 }) => (
            <span
              className={isLine ? 'LineScore-item' : undefined}
              onMouseEnter={event => {
                if (!disabled && hover) setHoverColor(hover(index + 1, event) || undefined);
              }}
            >
              {!isLine && <Icon icon={defaultIcon} />}
            </span>
          )}
          onMouseLeave={() => setHoverColor(undefined)}
          onChange={(next: number) => {
            setValue(next);
            if (eventRef.current) callback?.(next, eventRef.current);
          }}
        />
      </ConfigProvider>
    </div>
  );
}
