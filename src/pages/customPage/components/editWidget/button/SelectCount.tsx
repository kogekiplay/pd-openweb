import { InputNumber, Select } from 'antd';

const CLOSE_VALUE = '__close__';
const CLOSE_SECTION = {
  label: _l('关闭'),
  value: CLOSE_VALUE,
};

export default function SelectCount({
  count = 5,
  maxCount = 10,
  minCount = 0,
  onChange,
  needCloseSelect = false,
  suffix = '',
  mode = 'default',
}: {
  count?: number | false | undefined;
  maxCount?: number | undefined;
  minCount?: number | undefined;
  onChange(value: number | false): void;
  needCloseSelect?: boolean | undefined;
  suffix?: string | undefined;
  mode?: string | undefined;
}) {
  if (mode === 'select' || needCloseSelect) {
    const numericList = Array.from({ length: Math.max(0, maxCount - minCount + 1) }, (_v, i) => i + minCount);
    const options: Array<{ label: string; value: number | string }> = [
      ...(needCloseSelect ? [CLOSE_SECTION] : []),
      ...numericList.map(item => ({ label: `${item}${suffix}`, value: item })),
    ];

    return (
      <Select<number | string>
        value={count === false ? CLOSE_VALUE : count}
        options={options}
        onChange={val => onChange(val === CLOSE_VALUE ? false : Number(val))}
        popupMatchSelectWidth={false}
        style={{ minWidth: 78, marginRight: 10 }}
      />
    );
  }

  return (
    <InputNumber
      min={minCount}
      max={maxCount}
      precision={0}
      step={1}
      controls
      changeOnWheel={false}
      suffix={suffix || undefined}
      value={typeof count === 'number' && Number.isFinite(count) ? count : minCount}
      onChange={val => {
        if (typeof val === 'number' && Number.isFinite(val)) {
          onChange(Math.min(maxCount, Math.max(minCount, Math.trunc(val))));
        }
      }}
      style={{ width: 84, marginRight: 10 }}
    />
  );
}
