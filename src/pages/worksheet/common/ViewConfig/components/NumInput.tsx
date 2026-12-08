import { useEffect, useState } from 'react';
import { Input } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const PointerConfigWrap = styled.div`
  display: flex;
  position: relative;
  border-bottom-left-radius: var(--radius-sm);
  border-top-left-radius: var(--radius-sm);
  border-bottom-right-radius: 0;
  border-top-right-radius: 0;
  input {
    width: 100%;
  }
  .addIcon {
    border-top-right-radius: var(--radius-sm);
  }
  .subIcon {
    border-bottom-right-radius: var(--radius-sm);
  }
  .numberControlBox {
    display: flex;
    flex-direction: column;
    .iconWrap {
      padding: 0 6px;
      border: 1px solid var(--color-border-secondary);
      border-left: none;
      height: 18px;
      &:first-child {
        border-bottom: none;
      }
      i {
        color: var(--color-text-tertiary);
      }
      &.disable {
        cursor: not-allowed;
        i {
          color: var(--color-border-secondary);
        }
      }
    }
  }
`;

export default function NumInput(props: {
  value: string | number;
  maxNum: number;
  minNum: number;
  className?: string | undefined;
  onChange(value: number): void;
}) {
  const { onChange, maxNum, minNum } = props;
  const [countNum, setCount] = useState(props.value);

  useEffect(() => {
    setCount(props.value);
  }, [props.value]);

  const handleChange = (event: import('react').ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.trim();
    setCount((value || '0').replace(/[^\d]/g, ''));
  };

  const changeNum = (num: number) => {
    setCount(num);
    onChange(num);
  };

  const handleBlur = () => {
    changeNum(parseInt(countNum as string) > maxNum ? maxNum : parseInt(countNum as string) < minNum ? minNum : parseInt(countNum as string));
  };

  const addNumber = () => {
    if (parseInt(((countNum as number) + 1) as unknown as string) > maxNum) {
      return;
    }

    changeNum(parseInt(((countNum as number) + 1) as unknown as string));
  };

  const reduceNumber = () => {
    if (parseInt(((countNum as number) - 1) as unknown as string) < minNum) {
      return;
    }

    changeNum(parseInt(((countNum as number) - 1) as unknown as string));
  };

  return (
    <PointerConfigWrap className={props.className}>
      <Input value={countNum} onChange={handleChange} onBlur={handleBlur} />
      <div className="numberControlBox">
        <div className={cx('iconWrap addIcon', { disable: maxNum && maxNum <= (countNum as number) })} onClick={addNumber}>
          <Icon icon="arrow-up-border" className="pointer" />
        </div>
        <div className={cx('iconWrap subIcon', { disable: minNum && minNum >= (countNum as number) })} onClick={reduceNumber}>
          <Icon icon="arrow-down-border" className="pointer" />
        </div>
      </div>
    </PointerConfigWrap>
  );
}
