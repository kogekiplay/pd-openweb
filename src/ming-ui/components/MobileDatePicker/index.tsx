import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import moment from 'moment';
import WheelDatePicker, { clampDate, resolveSafeBounds, toValidDate } from './WheelDatePicker';
import type { DateConfigInput, DateInput } from './WheelDatePicker';
import './index.less';

export type MobileDatePickerPrecision = 'year' | 'month' | 'date' | 'hour' | 'minite' | 'second';

export interface MobileDatePickerProps {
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
  precision?: MobileDatePickerPrecision | string | undefined;
  dateConfig?: DateConfigInput | undefined;
  minuteStep?: number | undefined;
  headerFormat?: string | undefined;
  confirmText?: ReactNode | undefined;
  cancelText?: ReactNode | undefined;
  showType?: string | undefined;
  disabled?: boolean | undefined;
  onSelect?: ((date: Date) => void) | undefined;
  onCancel?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
  onChange?: ((date: Date) => void) | undefined;
}

const DEFAULT_DATE_STRING_RE = /^[A-Za-z]{3} [A-Za-z]{3} \d{1,2} \d{4} \d{2}:\d{2}:\d{2} GMT[+-]\d{4} \(.+\)$/;

const PRECISION_UNIT: Record<string, moment.unitOfTime.StartOf> = {
  year: 'year',
  month: 'month',
  date: 'day',
  hour: 'hour',
  minite: 'minute',
  second: 'second',
};

const getWeekdayText = (day: number): string =>
  [_l('日'), _l('一'), _l('二'), _l('三'), _l('四'), _l('五'), _l('六')][day] || '';

const getDate = (date: DateInput, minuteStep?: number): Date => {
  const parsed = toValidDate(date);
  if (parsed) {
    return parsed;
  }
  if (minuteStep) {
    return moment().set({ m: 0, s: 0, ms: 0 }).toDate();
  }
  return new Date();
};

const getPrecisionRangeDate = (timestamp: number | undefined, precision: string, type: 'min' | 'max'): Date | undefined => {
  if (timestamp === undefined || !Number.isFinite(timestamp)) return undefined;

  const momentDate = moment(timestamp);
  if (!momentDate.isValid()) return undefined;

  const unit = PRECISION_UNIT[precision] || 'second';
  return momentDate[type === 'max' ? 'endOf' : 'startOf'](unit).toDate();
};

const getDateInRange = (date: Date, min?: Date, max?: Date): Date => {
  if (!min && !max) return date;
  const bounds = resolveSafeBounds(min, max);
  return clampDate(date, bounds.min, bounds.max);
};

export function snapMinuteByStep(nextDate: Date, prevDate: Date, minuteStep?: number): Date {
  if (!minuteStep || !Number.isFinite(minuteStep) || minuteStep <= 1) {
    return nextDate;
  }

  const nextMoment = moment(nextDate);
  const prevMoment = moment(prevDate);
  const currentMinute = nextMoment.minute();
  const remainder = currentMinute % minuteStep;

  if (!remainder) {
    return nextDate;
  }

  if (nextMoment.isBefore(prevMoment)) {
    return nextMoment.clone().set({ m: currentMinute - remainder }).toDate();
  }
  if (prevMoment.isBefore(nextMoment)) {
    return nextMoment.clone().set({ m: currentMinute - remainder + minuteStep }).toDate();
  }
  return nextDate;
}

export default function MobileDatePicker(props: MobileDatePickerProps) {
  const {
    isOpen = false,
    isPopup = true,
    theme = 'ios',
    customHeader,
    showHeader = true,
    showFooter = true,
    showCaption = true,
    value,
    onSelect,
    onCancel,
    onClose,
    onChange,
    precision = 'second',
    dateConfig: customDateConfig,
    confirmText,
    cancelText,
    headerFormat = 'YYYY/MM/DD',
    minuteStep,
    min,
    max,
  } = props;

  const clearDisable = !value || DEFAULT_DATE_STRING_RE.test(String(value));

  // Parent form rerenders may recreate equal Date bounds; stable timestamps preserve the user's wheel selection.
  const minValid = toValidDate(min);
  const maxValid = toValidDate(max);
  const minTimestamp = minValid ? minValid.getTime() : undefined;
  const maxTimestamp = maxValid ? maxValid.getTime() : undefined;

  const pickerMin = useMemo(() => getPrecisionRangeDate(minTimestamp, precision, 'min'), [minTimestamp, precision]);
  const pickerMax = useMemo(() => getPrecisionRangeDate(maxTimestamp, precision, 'max'), [maxTimestamp, precision]);
  const [dateTime, setDateTime] = useState<Date>(() => getDateInRange(getDate(value, minuteStep), pickerMin, pickerMax));

  useEffect(() => {
    setDateTime(getDateInRange(getDate(value, minuteStep), pickerMin, pickerMax));
  }, [value, minuteStep, pickerMin, pickerMax]);

  const effectiveDateConfig = useMemo<DateConfigInput>(() => {
    if (customDateConfig) {
      return customDateConfig;
    }

    const year = {
      format: 'YYYY',
      caption: _l('年'),
      step: 1,
    };
    const month = {
      format: 'MM',
      caption: _l('月'),
      step: 1,
    };
    const date = {
      format: (currentDate: Date) => `${moment(currentDate).format('DD')} ${getWeekdayText(currentDate.getDay())}`,
      caption: _l('日/周'),
      step: 1,
    };
    const hour = {
      format: 'hh',
      caption: _l('时'),
      step: 1,
    };
    const minute = {
      format: 'mm',
      caption: _l('分'),
      step: minuteStep && Number.isFinite(minuteStep) && minuteStep > 0 ? minuteStep : 1,
    };
    const second = {
      format: 'ss',
      caption: _l('秒'),
      step: 1,
    };

    const presetMap: Record<MobileDatePickerPrecision, DateConfigInput> = {
      year: { year },
      month: { year, month },
      date: { year, month, date },
      hour: { year, month, date, hour },
      minite: { year, month, date, hour, minute },
      second: { year, month, date, hour, minute, second },
    };

    return presetMap[precision as MobileDatePickerPrecision] || presetMap.second;
  }, [customDateConfig, minuteStep, precision]);

  const handleClear = () => {
    if (clearDisable) return;
    onCancel?.();
  };

  const renderHeader = (headerContent: ReactNode) => {
    return (
      <div className="customHeaderBox">
        <span className="headerText">{headerContent}</span>
        <span className={`btnClear ${clearDisable ? 'btnDisable' : ''}`} onClick={handleClear}>
          {_l('清除')}
        </span>
      </div>
    );
  };

  const handleDateChange = (nextDate: Date) => {
    const snapped = snapMinuteByStep(nextDate, dateTime, minuteStep);
    const bounded = getDateInRange(snapped, pickerMin, pickerMax);
    setDateTime(bounded);
    onChange?.(bounded);
  };

  return (
    <WheelDatePicker
      customHeader={renderHeader(customHeader)}
      isOpen={isOpen}
      isPopup={isPopup}
      showHeader={showHeader}
      showFooter={showFooter}
      showCaption={showCaption}
      dateConfig={effectiveDateConfig}
      theme={theme}
      headerFormat={headerFormat}
      value={dateTime}
      min={pickerMin}
      max={pickerMax}
      onSelect={onSelect}
      onCancel={onClose}
      confirmText={confirmText || _l('确认')}
      cancelText={cancelText || _l('取消')}
      onChange={handleDateChange}
    />
  );
}
