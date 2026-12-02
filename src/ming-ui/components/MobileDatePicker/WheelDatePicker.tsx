import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import moment from 'moment';

export type DateInput = Date | moment.Moment | string | number | null | undefined;

export type WheelUnitKey = 'year' | 'month' | 'date' | 'hour' | 'minute' | 'second';
export type WheelUnitType = 'Year' | 'Month' | 'Date' | 'Hour' | 'Minute' | 'Second';

export interface DateConfigItem {
  format?: string | ((date: Date) => string);
  caption?: ReactNode;
  step?: number;
}

export type DateConfigObject = Partial<Record<WheelUnitKey | string, DateConfigItem>>;
export type DateConfigInput = DateConfigObject | string[];

export interface NormalizedDateConfigItem {
  key: WheelUnitKey;
  type: WheelUnitType;
  format: string | ((date: Date) => string);
  caption: ReactNode;
  step: number;
}

export interface WheelDatePickerProps {
  isOpen?: boolean | undefined;
  isPopup?: boolean | undefined;
  theme?: string | undefined;
  customHeader?: ReactNode | undefined;
  showHeader?: boolean | undefined;
  showFooter?: boolean | undefined;
  showCaption?: boolean | undefined;
  value?: DateInput | undefined;
  min?: DateInput | undefined;
  max?: DateInput | undefined;
  dateConfig?: DateConfigInput | undefined;
  headerFormat?: string | undefined;
  confirmText?: ReactNode | undefined;
  cancelText?: ReactNode | undefined;
  onChange?: ((date: Date) => void) | undefined;
  onSelect?: ((date: Date) => void) | undefined;
  onCancel?: (() => void) | undefined;
}

export const DEFAULT_MIN_DATE = new Date(1900, 0, 1, 0, 0, 0, 0);
export const DEFAULT_MAX_DATE = new Date(2100, 11, 31, 23, 59, 59, 999);

export const WHEEL_ITEM_HEIGHT = 40;
export const WHEEL_ITEM_COUNT = 10;
export const WHEEL_MIDDLE_INDEX = Math.floor(WHEEL_ITEM_COUNT / 2);
const WHEEL_MIDDLE_Y = -WHEEL_ITEM_HEIGHT * WHEEL_MIDDLE_INDEX;
const SNAP_DURATION_MS = 200;
const TAP_THRESHOLD_PX = 6;
const MAX_STEPS_PER_MOVE = 20;

const VALID_THEMES = new Set(['default', 'dark', 'ios', 'android', 'android-dark']);

const DEFAULT_DATE_CONFIG_MAP: Record<WheelUnitKey, { format: string; caption: string; step: number }> = {
  year: { format: 'YYYY', caption: 'Year', step: 1 },
  month: { format: 'M', caption: 'Mon', step: 1 },
  date: { format: 'D', caption: 'Day', step: 1 },
  hour: { format: 'hh', caption: 'Hour', step: 1 },
  minute: { format: 'mm', caption: 'Min', step: 1 },
  second: { format: 'ss', caption: 'Sec', step: 1 },
};

const DEFAULT_DATE_CONFIG: DateConfigObject = {
  year: DEFAULT_DATE_CONFIG_MAP.year,
  month: DEFAULT_DATE_CONFIG_MAP.month,
  date: DEFAULT_DATE_CONFIG_MAP.date,
};

const UNIT_KEY_TO_TYPE: Record<WheelUnitKey, WheelUnitType> = {
  year: 'Year',
  month: 'Month',
  date: 'Date',
  hour: 'Hour',
  minute: 'Minute',
  second: 'Second',
};

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' && typeof document !== 'undefined' ? useLayoutEffect : useEffect;

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function isWheelUnitKey(key: string): key is WheelUnitKey {
  return Object.prototype.hasOwnProperty.call(DEFAULT_DATE_CONFIG_MAP, key);
}

const KNOWN_DATE_FORMATS = [
  moment.ISO_8601,
  'YYYY-MM-DD HH:mm:ss',
  'YYYY-MM-DD HH:mm',
  'YYYY-MM-DD HH',
  'YYYY-MM-DD',
  'YYYY-M-D HH:mm:ss',
  'YYYY-M-D HH:mm',
  'YYYY-M-D',
  'YYYY/MM/DD HH:mm:ss',
  'YYYY/MM/DD HH:mm',
  'YYYY/MM/DD HH',
  'YYYY/MM/DD',
  'YYYY/M/D HH:mm:ss',
  'YYYY/M/D HH:mm',
  'YYYY/M/D',
  'YYYY-MM',
  'YYYY/MM',
  'YYYY',
  'HH:mm:ss',
  'HH:mm',
];

/**
 * Safely convert Date / moment / string / timestamp into a valid Date instance.
 * Returns null for invalid, empty, or unsupported inputs without ever throwing.
 */
export function toValidDate(input: unknown): Date | null {
  if (input === null || input === undefined || input === '') return null;

  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : new Date(input.getTime());
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    const parsed = new Date(input);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (typeof input === 'object') {
    const candidate = input as { isValid?: unknown; toDate?: unknown; valueOf?: unknown };
    if (typeof candidate.isValid === 'function' && !candidate.isValid()) {
      return null;
    }
    if (typeof candidate.toDate === 'function') {
      const converted = candidate.toDate();
      if (converted instanceof Date && !Number.isNaN(converted.getTime())) {
        return new Date(converted.getTime());
      }
      return null;
    }
    if (typeof candidate.valueOf === 'function') {
      const primitive = candidate.valueOf();
      if (typeof primitive === 'number' && Number.isFinite(primitive)) {
        const parsed = new Date(primitive);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
      }
    }
    return null;
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    const strictMoment = moment(trimmed, KNOWN_DATE_FORMATS, true);
    if (strictMoment.isValid()) {
      const converted = strictMoment.toDate();
      if (!Number.isNaN(converted.getTime())) {
        return converted;
      }
    }
    const native = new Date(trimmed);
    return Number.isNaN(native.getTime()) ? null : native;
  }

  return null;
}

export function resolveSafeBounds(min?: DateInput, max?: DateInput): { min: Date; max: Date } {
  const resolvedMin = toValidDate(min) ?? new Date(DEFAULT_MIN_DATE.getTime());
  const resolvedMax = toValidDate(max) ?? new Date(DEFAULT_MAX_DATE.getTime());
  if (resolvedMin.getTime() > resolvedMax.getTime()) {
    return { min: resolvedMin, max: new Date(resolvedMin.getTime()) };
  }
  return { min: resolvedMin, max: resolvedMax };
}

export function clampDate(date: Date, min: Date, max: Date): Date {
  const time = date.getTime();
  if (time < min.getTime()) return new Date(min.getTime());
  if (time > max.getTime()) return new Date(max.getTime());
  return new Date(time);
}

export function convertDate(date: DateInput, format: string): string {
  const safe = toValidDate(date);
  if (!safe) return '';
  const yearText = String(safe.getFullYear());
  const tokens: Array<[RegExp, number]> = [
    [/(M+)/g, safe.getMonth() + 1],
    [/(D+)/g, safe.getDate()],
    [/(h+)/g, safe.getHours()],
    [/(H+)/g, safe.getHours()],
    [/(m+)/g, safe.getMinutes()],
    [/(s+)/g, safe.getSeconds()],
  ];

  let result = format.replace(/(Y+)/g, match => yearText.slice(Math.max(0, yearText.length - match.length)));
  for (const [pattern, num] of tokens) {
    result = result.replace(pattern, match => (match.length === 1 ? String(num) : String(num).padStart(2, '0')));
  }
  return result;
}

export function nextYear(now: DateInput, index = 0): Date {
  const safe = toValidDate(now) ?? new Date();
  const year = safe.getFullYear() + index;
  const month = safe.getMonth();
  const dayOfMonth = Math.min(safe.getDate(), daysInMonth(year, month));
  return new Date(
    year,
    month,
    dayOfMonth,
    safe.getHours(),
    safe.getMinutes(),
    safe.getSeconds(),
    safe.getMilliseconds(),
  );
}

export function nextMonth(now: DateInput, index = 0): Date {
  const safe = toValidDate(now) ?? new Date();
  const year = safe.getFullYear();
  const month = safe.getMonth() + index;
  const dayOfMonth = Math.min(safe.getDate(), daysInMonth(year, month));
  return new Date(
    year,
    month,
    dayOfMonth,
    safe.getHours(),
    safe.getMinutes(),
    safe.getSeconds(),
    safe.getMilliseconds(),
  );
}

export function nextDate(now: DateInput, index = 0): Date {
  const safe = toValidDate(now) ?? new Date();
  return new Date(
    safe.getFullYear(),
    safe.getMonth(),
    safe.getDate() + index,
    safe.getHours(),
    safe.getMinutes(),
    safe.getSeconds(),
    safe.getMilliseconds(),
  );
}

export function nextHour(now: DateInput, index = 0): Date {
  const safe = toValidDate(now) ?? new Date();
  return new Date(safe.getTime() + index * 60 * 60 * 1000);
}

export function nextMinute(now: DateInput, index = 0): Date {
  const safe = toValidDate(now) ?? new Date();
  return new Date(safe.getTime() + index * 60 * 1000);
}

export function nextSecond(now: DateInput, index = 0): Date {
  const safe = toValidDate(now) ?? new Date();
  return new Date(safe.getTime() + index * 1000);
}

export function stepWheelDate(type: WheelUnitType, date: Date, delta: number): Date {
  switch (type) {
    case 'Year':
      return nextYear(date, delta);
    case 'Month':
      return nextMonth(date, delta);
    case 'Date':
      return nextDate(date, delta);
    case 'Hour':
      return nextHour(date, delta);
    case 'Minute':
      return nextMinute(date, delta);
    case 'Second':
      return nextSecond(date, delta);
  }
}

export function normalizeDateConfig(dateConfig?: DateConfigInput): NormalizedDateConfigItem[] {
  const source = dateConfig ?? DEFAULT_DATE_CONFIG;
  const result: NormalizedDateConfigItem[] = [];

  if (Array.isArray(source)) {
    for (const rawKey of source) {
      if (typeof rawKey !== 'string') continue;
      const lowerKey = rawKey.toLowerCase();
      if (!isWheelUnitKey(lowerKey)) continue;
      const base = DEFAULT_DATE_CONFIG_MAP[lowerKey];
      result.push({
        key: lowerKey,
        type: UNIT_KEY_TO_TYPE[lowerKey],
        format: base.format,
        caption: base.caption,
        step: base.step,
      });
    }
    return result;
  }

  for (const rawKey of Object.keys(source)) {
    const lowerKey = rawKey.toLowerCase();
    if (!isWheelUnitKey(lowerKey)) continue;
    const base = DEFAULT_DATE_CONFIG_MAP[lowerKey];
    const custom = source[rawKey];
    const step = custom && typeof custom.step === 'number' && Number.isFinite(custom.step) && custom.step > 0
      ? custom.step
      : base.step;
    result.push({
      key: lowerKey,
      type: UNIT_KEY_TO_TYPE[lowerKey],
      format: custom?.format ?? base.format,
      caption: custom?.caption !== undefined ? custom.caption : base.caption,
      step,
    });
  }

  return result;
}

function buildWheelDates(baseDate: Date, type: WheelUnitType, step: number): Date[] {
  const list: Date[] = [];
  for (let i = 0; i < WHEEL_ITEM_COUNT; i++) {
    list.push(stepWheelDate(type, baseDate, (i - WHEEL_MIDDLE_INDEX) * step));
  }
  return list;
}

interface WheelColumnProps {
  value: Date;
  min: Date;
  max: Date;
  type: WheelUnitType;
  step: number;
  format: string | ((date: Date) => string);
  onSelect: (date: Date) => void;
}

interface GestureState {
  dragging: boolean;
  animating: boolean;
  hasMoved: boolean;
  startY: number;
  startTranslateY: number;
  currentIndex: number;
  moveDateCount: number;
  startTarget: EventTarget | null;
}

function getEventPageY(event: TouchEvent | MouseEvent): number {
  if ('targetTouches' in event) {
    const activeTouch = event.targetTouches.item(0) ?? event.changedTouches.item(0);
    return activeTouch ? activeTouch.pageY : 0;
  }
  return event.pageY;
}

function WheelColumn(props: WheelColumnProps) {
  const { value, min, max, type, step, format, onSelect } = props;
  const valueTime = value.getTime();

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLUListElement | null>(null);
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [dates, setDates] = useState<Date[]>(() => buildWheelDates(value, type, step));
  const [translateY, setTranslateY] = useState<number>(WHEEL_MIDDLE_Y);
  const [marginTop, setMarginTop] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const datesRef = useRef<Date[]>(dates);
  datesRef.current = dates;

  const translateYRef = useRef<number>(translateY);
  translateYRef.current = translateY;

  const latestPropsRef = useRef({ value, min, max, type, step, onSelect });
  latestPropsRef.current = { value, min, max, type, step, onSelect };

  const gestureRef = useRef<GestureState>({
    dragging: false,
    animating: false,
    hasMoved: false,
    startY: 0,
    startTranslateY: WHEEL_MIDDLE_Y,
    currentIndex: WHEEL_MIDDLE_INDEX,
    moveDateCount: 0,
    startTarget: null,
  });

  const clearSnapTimer = useCallback(() => {
    if (snapTimerRef.current !== null) {
      clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearSnapTimer();
    const nextList = buildWheelDates(new Date(valueTime), type, step);
    datesRef.current = nextList;
    translateYRef.current = WHEEL_MIDDLE_Y;
    gestureRef.current.animating = false;
    gestureRef.current.dragging = false;
    gestureRef.current.currentIndex = WHEEL_MIDDLE_INDEX;
    gestureRef.current.moveDateCount = 0;
    setDates(nextList);
    setTranslateY(WHEEL_MIDDLE_Y);
    setMarginTop(0);
    setIsAnimating(false);
  }, [valueTime, type, step, clearSnapTimer]);

  const shiftDates = useCallback((direction: 1 | -1) => {
    const { type: unitType, step: unitStep } = latestPropsRef.current;
    const currentList = datesRef.current;
    const gesture = gestureRef.current;
    let nextList: Date[];

    if (direction === 1) {
      const tail = currentList[currentList.length - 1];
      if (!tail) return;
      gesture.currentIndex += 1;
      nextList = [...currentList.slice(1), stepWheelDate(unitType, tail, unitStep)];
    } else {
      const head = currentList[0];
      if (!head) return;
      gesture.currentIndex -= 1;
      nextList = [stepWheelDate(unitType, head, -unitStep), ...currentList.slice(0, currentList.length - 1)];
    }

    datesRef.current = nextList;
    setDates(nextList);
    setMarginTop((gesture.currentIndex - WHEEL_MIDDLE_INDEX) * WHEEL_ITEM_HEIGHT);
  }, []);

  const animateToIndex = useCallback(
    (targetIndex: number, explicitDate?: Date) => {
      const gesture = gestureRef.current;
      clearSnapTimer();
      gesture.animating = true;
      setIsAnimating(true);
      const nextY = -targetIndex * WHEEL_ITEM_HEIGHT;
      translateYRef.current = nextY;
      setTranslateY(nextY);

      snapTimerRef.current = setTimeout(() => {
        snapTimerRef.current = null;
        gesture.animating = false;
        setIsAnimating(false);
        const { min: boundMin, max: boundMax, type: unitType, step: unitStep, onSelect: notifySelect } =
          latestPropsRef.current;
        const selected = explicitDate ?? datesRef.current[WHEEL_MIDDLE_INDEX];
        if (selected) {
          const clamped = clampDate(selected, boundMin, boundMax);
          if (clamped.getTime() !== selected.getTime()) {
            const resetList = buildWheelDates(clamped, unitType, unitStep);
            datesRef.current = resetList;
            translateYRef.current = WHEEL_MIDDLE_Y;
            gesture.currentIndex = WHEEL_MIDDLE_INDEX;
            setDates(resetList);
            setTranslateY(WHEEL_MIDDLE_Y);
            setMarginTop(0);
          }
          notifySelect(clamped);
        }
      }, SNAP_DURATION_MS);
    },
    [clearSnapTimer],
  );

  const handleTapItem = useCallback(
    (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      const itemEl = target.closest('[data-wheel-index]');
      if (!itemEl) return false;
      const rawIndex = itemEl.getAttribute('data-wheel-index');
      if (rawIndex === null) return false;
      const clickedIndex = Number.parseInt(rawIndex, 10);
      if (!Number.isFinite(clickedIndex) || clickedIndex === WHEEL_MIDDLE_INDEX) return false;

      const targetDate = datesRef.current[clickedIndex];
      if (!targetDate) return false;

      const { min: boundMin, max: boundMax } = latestPropsRef.current;
      if (targetDate.getTime() < boundMin.getTime() || targetDate.getTime() > boundMax.getTime()) {
        return false;
      }

      const offset = clickedIndex - WHEEL_MIDDLE_INDEX;
      const direction: 1 | -1 = offset > 0 ? 1 : -1;
      const steps = Math.abs(offset);
      for (let i = 0; i < steps; i++) {
        shiftDates(direction);
      }
      animateToIndex(gestureRef.current.currentIndex, targetDate);
      return true;
    },
    [shiftDates, animateToIndex],
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const handleStart = (event: TouchEvent | MouseEvent) => {
      const gesture = gestureRef.current;
      gesture.dragging = true;
      gesture.hasMoved = false;
      gesture.startY = getEventPageY(event);
      gesture.startTranslateY = translateYRef.current;
      gesture.moveDateCount = 0;
      gesture.startTarget = event.target;
    };

    const handleMove = (event: TouchEvent | MouseEvent) => {
      const gesture = gestureRef.current;
      if (!gesture.dragging) return;

      const currentY = getEventPageY(event);
      const deltaY = currentY - gesture.startY;
      if (Math.abs(deltaY) > TAP_THRESHOLD_PX) {
        gesture.hasMoved = true;
      }

      const nextY = gesture.startTranslateY + deltaY;
      const direction: 1 | -1 = deltaY > 0 ? -1 : 1;
      const { min: boundMin, max: boundMax } = latestPropsRef.current;
      const centerDate = datesRef.current[WHEEL_MIDDLE_INDEX];

      if (centerDate) {
        if (centerDate.getTime() < boundMin.getTime() && direction === -1) {
          return;
        }
        if (centerDate.getTime() > boundMax.getTime() && direction === 1) {
          return;
        }
      }

      let steps = 0;
      while (steps < MAX_STEPS_PER_MOVE) {
        const shouldShift =
          direction === 1
            ? gesture.currentIndex * WHEEL_ITEM_HEIGHT + WHEEL_ITEM_HEIGHT / 2 < -nextY
            : gesture.currentIndex * WHEEL_ITEM_HEIGHT - WHEEL_ITEM_HEIGHT / 2 > -nextY;
        if (!shouldShift) break;

        const currentCenter = datesRef.current[WHEEL_MIDDLE_INDEX];
        if (currentCenter) {
          if (direction === -1 && currentCenter.getTime() < boundMin.getTime()) break;
          if (direction === 1 && currentCenter.getTime() > boundMax.getTime()) break;
        }

        gesture.moveDateCount += direction;
        shiftDates(direction);
        steps += 1;
      }

      translateYRef.current = nextY;
      setTranslateY(nextY);
    };

    const handleEnd = (event: TouchEvent | MouseEvent) => {
      const gesture = gestureRef.current;
      if (!gesture.dragging) return;
      gesture.dragging = false;

      const endY = getEventPageY(event);
      const deltaY = endY - gesture.startY;

      if (!gesture.hasMoved && gesture.moveDateCount === 0 && Math.abs(deltaY) <= TAP_THRESHOLD_PX) {
        if (handleTapItem(gesture.startTarget)) {
          return;
        }
      }

      const direction: 1 | -1 = deltaY > 0 ? -1 : 1;
      const { min: boundMin, max: boundMax } = latestPropsRef.current;

      let guard = 0;
      while (guard < MAX_STEPS_PER_MOVE && gesture.moveDateCount !== 0) {
        const centerDate = datesRef.current[WHEEL_MIDDLE_INDEX];
        if (!centerDate) break;
        if (direction === -1 && centerDate.getTime() < boundMin.getTime()) {
          shiftDates(1);
          gesture.moveDateCount += 1;
          guard += 1;
        } else if (direction === 1 && centerDate.getTime() > boundMax.getTime()) {
          shiftDates(-1);
          gesture.moveDateCount -= 1;
          guard += 1;
        } else {
          break;
        }
      }

      animateToIndex(gesture.currentIndex);
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      if (gestureRef.current.animating) return;
      handleStart(event);
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      if (gestureRef.current.animating) return;
      handleMove(event);
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      if (gestureRef.current.animating) return;
      handleEnd(event);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (gestureRef.current.animating) return;
      handleMove(event);
    };

    const handleMouseUp = (event: MouseEvent) => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      if (gestureRef.current.animating) return;
      handleEnd(event);
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (gestureRef.current.animating) return;
      handleStart(event);
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    };

    viewport.addEventListener('touchstart', handleTouchStart, { passive: false });
    viewport.addEventListener('touchmove', handleTouchMove, { passive: false });
    viewport.addEventListener('touchend', handleTouchEnd, { passive: false });
    viewport.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    viewport.addEventListener('mousedown', handleMouseDown);

    return () => {
      viewport.removeEventListener('touchstart', handleTouchStart);
      viewport.removeEventListener('touchmove', handleTouchMove);
      viewport.removeEventListener('touchend', handleTouchEnd);
      viewport.removeEventListener('touchcancel', handleTouchEnd);
      viewport.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      clearSnapTimer();
    };
  }, [animateToIndex, clearSnapTimer, handleTapItem, shiftDates]);

  const scrollStyle: CSSProperties = {
    transform: `translateY(${translateY}px)`,
    marginTop,
    transition: isAnimating ? `transform ${SNAP_DURATION_MS}ms ease-out` : undefined,
  };

  return (
    <div className="datepicker-col-1">
      <div ref={viewportRef} className="datepicker-viewport">
        <div className="datepicker-wheel">
          <ul ref={scrollRef} className="datepicker-scroll" style={scrollStyle}>
            {dates.map((itemDate, index) => {
              const isDisabled = itemDate.getTime() < min.getTime() || itemDate.getTime() > max.getTime();
              const label = typeof format === 'function' ? format(itemDate) : convertDate(itemDate, format);
              return (
                <li
                  key={`${type}-${index}`}
                  data-wheel-index={index}
                  className={isDisabled ? 'disabled' : undefined}
                >
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

interface WheelPanelProps {
  theme: string;
  value: Date;
  min: Date;
  max: Date;
  customHeader?: ReactNode | undefined;
  showHeader: boolean;
  showFooter: boolean;
  showCaption: boolean;
  dateConfig?: DateConfigInput | undefined;
  headerFormat: string;
  confirmText: ReactNode;
  cancelText: ReactNode;
  onChange?: ((date: Date) => void) | undefined;
  onSelect?: ((date: Date) => void) | undefined;
  onCancel?: (() => void) | undefined;
}

function WheelPanel(props: WheelPanelProps) {
  const {
    theme,
    value,
    min,
    max,
    customHeader,
    showHeader,
    showFooter,
    showCaption,
    dateConfig,
    headerFormat,
    confirmText,
    cancelText,
    onChange,
    onSelect,
    onCancel,
  } = props;

  const minTime = min.getTime();
  const maxTime = max.getTime();
  const propValueTime = value.getTime();

  const [selectedValue, setSelectedValue] = useState<Date>(() => clampDate(value, min, max));

  useEffect(() => {
    const nextClamped = clampDate(new Date(propValueTime), new Date(minTime), new Date(maxTime));
    setSelectedValue(prev => (prev.getTime() === nextClamped.getTime() ? prev : nextClamped));
  }, [propValueTime, minTime, maxTime]);

  const configList = useMemo(() => normalizeDateConfig(dateConfig), [dateConfig]);
  const themeClassName = VALID_THEMES.has(theme) ? theme : 'default';

  const handleColumnSelect = useCallback(
    (nextDateValue: Date) => {
      const clamped = clampDate(nextDateValue, new Date(minTime), new Date(maxTime));
      setSelectedValue(clamped);
      onChange?.(clamped);
    },
    [minTime, maxTime, onChange],
  );

  const handleConfirm = useCallback(() => {
    const clamped = clampDate(selectedValue, new Date(minTime), new Date(maxTime));
    onSelect?.(clamped);
  }, [selectedValue, minTime, maxTime, onSelect]);

  return (
    <div className={`datepicker ${themeClassName}`}>
      {showHeader && (
        <div className="datepicker-header">{customHeader || convertDate(selectedValue, headerFormat)}</div>
      )}
      {showCaption && (
        <div className="datepicker-caption">
          {configList.map(item => (
            <div key={item.key} className="datepicker-caption-item">
              {item.caption}
            </div>
          ))}
        </div>
      )}
      <div className="datepicker-content">
        {configList.map(item => (
          <WheelColumn
            key={item.key}
            value={selectedValue}
            min={min}
            max={max}
            type={item.type}
            step={item.step}
            format={item.format}
            onSelect={handleColumnSelect}
          />
        ))}
      </div>
      {showFooter && (
        <div className="datepicker-navbar">
          <a className="datepicker-navbar-btn" onClick={handleConfirm}>
            {confirmText}
          </a>
          <a className="datepicker-navbar-btn" onClick={onCancel}>
            {cancelText}
          </a>
        </div>
      )}
    </div>
  );
}

export default function WheelDatePicker(props: WheelDatePickerProps) {
  const {
    isOpen = false,
    isPopup = true,
    theme = 'ios',
    customHeader,
    showHeader = true,
    showFooter = true,
    showCaption = true,
    value,
    min,
    max,
    dateConfig,
    headerFormat = 'YYYY/MM/DD',
    confirmText = '完成',
    cancelText = '取消',
    onChange,
    onSelect,
    onCancel,
  } = props;

  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null);

  const bounds = useMemo(() => resolveSafeBounds(min, max), [min, max]);
  const resolvedValue = useMemo(() => {
    const parsed = toValidDate(value) ?? new Date();
    return clampDate(parsed, bounds.min, bounds.max);
  }, [value, bounds.min, bounds.max]);

  useIsomorphicLayoutEffect(() => {
    if (!isPopup || !isOpen || typeof document === 'undefined' || !document.body) {
      setPortalContainer(null);
      return undefined;
    }

    const container = document.createElement('div');
    container.classList.add('Modal-Portal');
    document.body.appendChild(container);
    setPortalContainer(container);

    return () => {
      setPortalContainer(null);
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
    };
  }, [isPopup, isOpen]);

  const handleModalBackdropClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        onCancel?.();
      }
    },
    [onCancel],
  );

  const panel = (
    <WheelPanel
      theme={theme}
      value={resolvedValue}
      min={bounds.min}
      max={bounds.max}
      customHeader={customHeader}
      showHeader={showHeader}
      showFooter={showFooter}
      showCaption={showCaption}
      dateConfig={dateConfig}
      headerFormat={headerFormat}
      confirmText={confirmText}
      cancelText={cancelText}
      onChange={onChange}
      onSelect={onSelect}
      onCancel={onCancel}
    />
  );

  if (!isPopup) {
    return panel;
  }

  if (!isOpen) {
    return null;
  }

  const modal = (
    <div onClick={handleModalBackdropClick} className="datepicker-modal">
      {panel}
    </div>
  );

  if (typeof document === 'undefined') {
    return modal;
  }

  if (!portalContainer) {
    return null;
  }

  return createPortal(modal, portalContainer);
}
