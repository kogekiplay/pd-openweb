import { useEffect, useRef, useState } from 'react';
import { InputNumber } from 'antd';
import type { FormControl } from 'src/utils/controlTypes';
import styled from 'styled-components';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import { numberSetting } from '../../util/advancedSettingBoundary';

const PointerConfigWrap = styled.div`
  display: flex;
  position: relative;
`;

export default function AttachmentConfig({ data = {}, minCount = 1, maxNum, onChange, attr }: { data?: FormControl | undefined; minCount?: number | undefined; maxNum?: number | undefined; onChange(value: Partial<FormControl>): void; attr: string }) {
  const maxcount = numberSetting(getAdvanceSetting(data, attr));
  const isUnbounded = data.type === 50;
  // 数值上限（data.type === 50 为 API 查询参数，无上限）
  const resolvedMaxNum = maxNum || (data.type === 28 ? 10 : 20);

  const normalizeExternalCount = (raw: string | number | undefined): number | null => {
    if (raw === '' || raw === undefined) return null;
    const parsed = typeof raw === 'number' ? raw : Number(raw);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  };

  const initialCount = normalizeExternalCount(maxcount);
  const [count, setCount] = useState<number | null>(initialCount);
  const latestCountRef = useRef<number | null>(initialCount);

  useEffect(() => {
    const next = normalizeExternalCount(maxcount);
    latestCountRef.current = next;
    setCount(next);
  }, [maxcount]);

  const dealValue = (value: string | number | null | undefined): number => {
    if (value === '' || value === null || value === undefined) return minCount;
    const parsedValue = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(parsedValue)) return minCount;
    const fixedValue = Math.trunc(parsedValue);
    const compareData = isUnbounded ? fixedValue : Math.min(resolvedMaxNum, fixedValue);
    return Math.max(minCount, compareData);
  };

  const handleChange = (val: string | number | null) => {
    if (val === null || val === '') {
      latestCountRef.current = null;
      setCount(null);
      return;
    }
    const next = dealValue(val);
    latestCountRef.current = next;
    setCount(next);
    onChange(handleAdvancedSettingChange(data, { [attr]: next }));
  };

  const handleBlur = () => {
    const next = dealValue(latestCountRef.current);
    if (latestCountRef.current !== next) {
      latestCountRef.current = next;
      setCount(next);
      onChange(handleAdvancedSettingChange(data, { [attr]: next }));
    }
  };

  return (
    <PointerConfigWrap>
      <InputNumber
        style={{ width: 88 }}
        min={minCount}
        {...(isUnbounded ? {} : { max: resolvedMaxNum })}
        precision={0}
        step={1}
        controls
        changeOnWheel={false}
        value={count}
        onChange={handleChange}
        onBlur={handleBlur}
      />
    </PointerConfigWrap>
  );
}
