import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Slider as AntdSlider, InputNumber } from 'antd';
import type { SliderSingleProps, TooltipProps } from 'antd';
import { browserIsMobile } from 'src/utils/common';
import { formatNumberFromInput } from 'src/utils/control';

export interface SliderScale {
  key?: string | number | undefined;
  value?: ReactNode;
}
export interface SliderColor {
  type?: number | undefined;
  color?: string | undefined;
  colors?: ReadonlyArray<{ key?: string | number | undefined; value?: string | undefined }> | undefined;
}
export interface SliderCellHandle {
  handleFocus(): void;
  handleBlur(): void;
}
export interface SliderProps {
  className?: string | undefined;
  style?: CSSProperties | undefined;
  readonly?: boolean | undefined;
  disabled?: boolean | undefined;
  from?: string | undefined;
  value?: number | string | boolean | null | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
  itemcolor?: SliderColor | string | undefined;
  itemnames?: ReadonlyArray<SliderScale> | '' | null | undefined;
  numStyle?: CSSProperties | undefined;
  barStyle?: CSSProperties | undefined;
  valueTextStyle?: CSSProperties | undefined;
  showScale?: boolean | undefined;
  showScaleText?: boolean | undefined;
  showTip?: boolean | undefined;
  showInput?: boolean | undefined;
  showNumber?: boolean | undefined;
  showDrag?: boolean | undefined;
  showAsPercent?: boolean | undefined;
  tipDirection?: TooltipProps['placement'];
  triggerWhenMove?: boolean | undefined;
  /** Drag/click preserve formatted strings, input/clamping may produce numbers, and clearing produces ''. */
  onChange?: ((value: number | string) => void) | undefined;
  liveUpdate?: boolean | undefined;
  inputClassName?: string | undefined;
  registerCell?: ((handle: SliderCellHandle) => void) | undefined;
}

function getColor(config: SliderColor | string, value: number | undefined, multiplier: number) {
  const primary = 'var(--color-primary)';
  if (typeof config === 'string') return primary;
  if (config.type === 1) return config.color || primary;
  if (config.type !== 2 || value === undefined) return primary;
  const threshold = (config.colors ?? [])
    .map(({ key, value: color }) => ({ limit: Number(key) * multiplier, color }))
    .filter(({ limit }) => Number.isFinite(limit) && value <= limit)
    .sort((first, second) => first.limit - second.limit)[0];
  return threshold?.color || primary;
}

function digits(step: number) {
  const [mantissa = '', exponent = '0'] = String(step).split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}

function displayValue(value: SliderProps['value'], multiplier: number, precision: number) {
  if (value == null || String(value).trim() === '') return undefined;
  const number = Number(value) * multiplier;
  if (!Number.isFinite(number)) return undefined;
  return multiplier === 1 ? number : Number(number.toFixed(precision));
}

export default function Slider({
  value: suppliedValue,
  className,
  style,
  disabled,
  readonly,
  itemcolor = { type: 1 },
  itemnames,
  numStyle,
  barStyle,
  valueTextStyle,
  showScale = true,
  showScaleText = true,
  showTip = true,
  showInput = true,
  showNumber = true,
  showDrag = true,
  showAsPercent = false,
  tipDirection,
  triggerWhenMove = false,
  onChange,
  liveUpdate = true,
  inputClassName,
  registerCell,
  min: suppliedMin = 0,
  max: suppliedMax = 100,
  step: suppliedStep = 5,
}: SliderProps) {
  const multiplier = showAsPercent ? 100 : 1;
  const min = suppliedMin * multiplier;
  const max = suppliedMax * multiplier;
  const step = (suppliedStep > 0 ? suppliedStep : 5) * multiplier;
  const precision = digits(step);
  const inactive = Boolean(disabled || readonly);
  const [value, setValue] = useState(() => displayValue(suppliedValue, multiplier, precision));
  const [inputValue, setInputValue] = useState(value);
  const input = useRef<HTMLInputElement | null>(null);
  const pendingInput = useRef<number | '' | undefined>(undefined);
  const lastMovingValue = useRef<number | undefined>(undefined);

  useEffect(() => {
    const next = displayValue(suppliedValue, multiplier, precision);
    setValue(next);
    if (document.activeElement !== input.current) setInputValue(next);
  }, [suppliedValue, multiplier, precision]);

  useEffect(() => {
    registerCell?.({ handleFocus: () => input.current?.focus(), handleBlur: () => input.current?.blur() });
  }, [registerCell]);

  const barColor = getColor(itemcolor, value, multiplier);
  const marks: SliderSingleProps['marks'] = {};
  if (showScale) {
    for (const item of itemnames || []) {
      const at = Number(item.key) * multiplier;
      if (!Number.isFinite(at) || at < min || at > max || item.value === undefined) continue;
      marks[at] = showScaleText ? <span style={valueTextStyle}>{item.value}</span> : <span aria-hidden />;
    }
  }

  const bound = (next: number) => Math.max(min, Math.min(max, next));
  const updateInput = (next: number | string | null) => {
    const clamped = next === null ? undefined : bound(Number(next));
    setValue(clamped);
    setInputValue(clamped);
    const result = clamped === undefined ? '' : clamped / multiplier;
    if (liveUpdate) onChange?.(result);
    else pendingInput.current = result;
  };
  const emitTrack = (next: number) => onChange?.(showAsPercent ? next / multiplier : next.toFixed(precision));
  const showEditor = showInput && !inactive;
  return (
    <div
      className={className}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        paddingInline: browserIsMobile() ? 0 : 7,
        ...style,
      }}
      onClick={inactive ? undefined : event => event.stopPropagation()}
    >
      <AntdSlider
        min={min}
        max={max}
        step={step}
        disabled={inactive}
        value={value ?? min}
        marks={marks}
        tooltip={{
          ...(tipDirection === undefined ? {} : { placement: tipDirection }),
          formatter: showTip && value !== undefined ? number => `${number}${showAsPercent ? '%' : ''}` : null,
        }}
        styles={{
          root: { flex: 1, minWidth: 20, ...barStyle },
          track: { backgroundColor: barColor },
          handle: {
            '--ant-slider-handle-color': barColor,
            '--ant-slider-handle-active-color': barColor,
            ...(showDrag ? {} : { display: 'none' }),
          } as CSSProperties,
        }}
        onChange={next => {
          setValue(next);
          setInputValue(next);
          // liveUpdate opts into input commits, while triggerWhenMove opts into drag commits.
          if (liveUpdate && triggerWhenMove) {
            lastMovingValue.current = next;
            emitTrack(next);
          }
        }}
        onChangeComplete={next => {
          if (next !== lastMovingValue.current) emitTrack(next);
          lastMovingValue.current = undefined;
        }}
      />
      {showEditor && (
        <InputNumber
          {...(inputClassName === undefined ? {} : { className: inputClassName })}
          ref={element => {
            input.current = element;
          }}
          style={{ width: 68 }}
          controls={false}
          changeOnWheel={false}
          min={min}
          max={max}
          step={step}
          value={inputValue ?? null}
          suffix={showAsPercent ? '%' : undefined}
          inputMode="decimal"
          parser={raw => formatNumberFromInput(raw ?? '', false)}
          onChange={updateInput}
          onInput={raw => {
            const parsed = formatNumberFromInput(raw, false);
            const number = Number(parsed);
            if (parsed && Number.isFinite(number) && number !== bound(number)) updateInput(number);
          }}
          onBlur={() => {
            const pending = pendingInput.current;
            pendingInput.current = undefined;
            if (pending !== undefined) onChange?.(pending);
          }}
        />
      )}
      {showNumber && !showEditor && (
        <span style={{ ...(disabled ? { color: 'var(--color-text-disabled)' } : {}), ...numStyle }}>
          {value === undefined ? '' : `${value}${showAsPercent ? '%' : ''}`}
        </span>
      )}
    </div>
  );
}
