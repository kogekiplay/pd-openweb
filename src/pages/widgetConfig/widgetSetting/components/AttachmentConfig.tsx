import { useEffect, useState } from 'react';
import { Input } from 'antd';
import type { ChangeEvent } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import { numberSetting } from '../../util/advancedSettingBoundary';

const PointerConfigWrap = styled.div`
  display: flex;
  position: relative;
  input {
    width: 70px;
  }
  .numberControlBox {
    display: flex;
    flex-direction: column;
    .iconWrap {
      padding: 0 6px;
      border: 1px solid var(--color-border-primary);
      border-left: none;
      height: 18px;
      &:first-child {
        border-bottom: none;
      }
      i {
        color: var(--color-text-tertiary);
      }
    }
  }
`;

export default function AttachmentConfig({ data = {}, minCount = 1, maxNum, onChange, attr }: { data?: FormControl | undefined; minCount?: number | undefined; maxNum?: number | undefined; onChange(value: Partial<FormControl>): void; attr: string }) {
  const maxcount = numberSetting(getAdvanceSetting(data, attr));

  // 数值上限
  if (!maxNum) {
    maxNum = data.type === 28 ? 10 : 20;
  }

  // 输入过程中存的是字符串（handleChange 里 value.replace(...) 的结果、
  // 以及来自高级设置的 maxcount），失焦后 dealValue 返回的是数字。两种都要收。
  const [count, setCount] = useState<string | number | undefined>();

  useEffect(() => {
    setCount(maxcount);
  }, [maxcount]);

  const dealValue = (value: string | number | undefined) => {
    const parsedValue = parseFloat(value as string);
    if (!value) return minCount;
    const fixedValue = Number(parsedValue).toFixed(0);
    const compareData = data.type === 50 ? fixedValue : Math.min(maxNum!, fixedValue as unknown as number);
    return Math.max(minCount, compareData as number);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.trim();
    setCount(value.replace(/[^\d]/g, ''));
  };

  const handleBlur = () => {
    setCount(dealValue(count));
    onChange(handleAdvancedSettingChange(data, { [attr]: dealValue(count) }));
  };

  const addNumber = () => {
    const nextCount = maxcount === '' ? '1' : maxcount + 1;
    const compareData = data.type === 50 ? nextCount : Math.min(maxNum!, Number(nextCount));
    onChange(handleAdvancedSettingChange(data, { [attr]: compareData }));
  };

  const reduceNumber = () => {
    onChange(handleAdvancedSettingChange(data, { [attr]: Math.max(minCount, Number(maxcount) - 1) }));
  };

  return (
    <PointerConfigWrap>
      <Input value={count} onChange={handleChange} onBlur={handleBlur} />
      <div className="numberControlBox">
        <div className="iconWrap addIcon" onClick={addNumber}>
          <Icon icon="arrow-up-border" className="pointer" />
        </div>
        <div className="iconWrap subIcon" onClick={reduceNumber}>
          <Icon icon="arrow-down-border" className="pointer" />
        </div>
      </div>
    </PointerConfigWrap>
  );
}
