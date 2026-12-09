import { useEffect, useRef, useState } from 'react';
import { InputNumber } from 'antd';
import styled from 'styled-components';

const StyledInputNumber = styled(InputNumber)`
  width: 100%;
`;

function toFiniteInteger(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  if (typeof raw === 'string' && raw.trim() === '') {
    return null;
  }
  const parsed = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return Math.trunc(parsed);
}

function clampInteger(value: number, minNum: number, maxNum: number): number {
  const lower = Number.isFinite(minNum) ? Math.trunc(minNum) : value;
  const upper = Number.isFinite(maxNum) ? Math.trunc(maxNum) : value;
  if (lower > upper) {
    return lower;
  }
  return Math.min(upper, Math.max(lower, Math.trunc(value)));
}

export default function NumInput(props: {
  value: string | number;
  maxNum: number;
  minNum: number;
  className?: string | undefined;
  onChange(value: number): void;
}) {
  const { value, maxNum, minNum, className, onChange } = props;
  const externalValue = toFiniteInteger(value);
  const [innerValue, setInnerValue] = useState<number | null>(externalValue);
  const latestValueRef = useRef<number | null>(externalValue);

  useEffect(() => {
    latestValueRef.current = externalValue;
    setInnerValue(externalValue);
  }, [externalValue]);

  const handleChange = (nextValue: string | number | null) => {
    const parsed = toFiniteInteger(nextValue);
    if (parsed === null) {
      latestValueRef.current = null;
      setInnerValue(null);
      return;
    }
    const clamped = clampInteger(parsed, minNum, maxNum);
    latestValueRef.current = clamped;
    setInnerValue(clamped);
    onChange(clamped);
  };

  const handleBlur = () => {
    const current = latestValueRef.current;
    const fallback = clampInteger(minNum, minNum, maxNum);
    const resolved = current === null ? fallback : clampInteger(current, minNum, maxNum);
    if (current !== resolved) {
      latestValueRef.current = resolved;
      setInnerValue(resolved);
      onChange(resolved);
    }
  };

  return (
    <StyledInputNumber
      className={className}
      value={innerValue}
      min={minNum}
      max={maxNum}
      precision={0}
      step={1}
      controls
      changeOnWheel={false}
      onChange={handleChange}
      onBlur={handleBlur}
    />
  );
}
