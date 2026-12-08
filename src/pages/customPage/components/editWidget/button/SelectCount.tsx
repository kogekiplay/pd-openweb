import { useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import 'rc-trigger/assets/index.css';
import { Icon } from 'ming-ui';

const SelectCountWrap = styled.div`
  display: flex;
  cursor: pointer;
  margin-right: 10px;
  position: relative;
  .countWrap {
    box-sizing: border-box;
    line-height: 30px;
    padding: 0 25px 0 10px;
    background: var(--color-background-input);
    border-radius: var(--radius-sm);
  }
  .operateWrap {
    position: absolute;
    top: 0;
    right: 0;
    .item {
      color: var(--color-text-tertiary);
      display: flex;
      width: 26px;
      height: 15px;
      justify-content: center;
      align-items: center;
      &:hover {
        color: var(--color-primary-text);
      }
    }
    .add {
      padding-top: 1px;
    }
    .sub {
      padding-bottom: 3px;
    }
  }
  .disabled {
    color: var(--color-border-primary) !important;
    &:hover {
    }
  }
`;

const CountList = styled.ul`
  padding: 6px 0;
  flex-direction: column;
  min-width: 60px;
  max-height: 300px;
  overflow-y: auto;
  border-radius: var(--radius-sm);
  background-color: var(--color-background-card);
  box-shadow: var(--shadow-lg);
  li {
    box-sizing: border-box;
    padding: 0 var(--space-3);
    line-height: 32px;
    transition: all 0.25s;
    cursor: pointer;
    border: none;
    width: 100%;
    &.active,
    &:hover {
      background-color: var(--color-background-hover);
    }
  }
`;
const CLOSE_SECTION = {
  label: _l('关闭'),
  value: false as const,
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
  const $ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const getList = () =>
    ((needCloseSelect ? [CLOSE_SECTION.value] : []) as (number | false)[]).concat(
      Array.from({ length: maxCount - minCount + 1 }).map((_v, i) => i + minCount),
    );
  return (
    <SelectCountWrap ref={$ref}>
      <Trigger
        action={['click']}
        popupAlign={{
          points: ['tl', 'bl'],
          offset: [0, 2],
        }}
        popupVisible={visible}
        onPopupVisibleChange={value => setVisible(value)}
        getPopupContainer={() => $ref.current!}
        popup={
          <CountList style={{ minWidth: _.get($ref, 'current.clientWidth') }}>
            {getList().map(item => (
              <li
                key={item as number}
                className={cx({ active: item === count })}
                onClick={() => {
                  onChange(item);
                  setVisible(false);
                }}
              >
                {CLOSE_SECTION.value === item ? CLOSE_SECTION.label : `${item}${suffix}`}
              </li>
            ))}
          </CountList>
        }
      >
        <div className="countWrap">{CLOSE_SECTION.value === count ? CLOSE_SECTION.label : `${count}${suffix}`}</div>
      </Trigger>
      {mode === 'default' ? (
        <div className="operateWrap">
          <div
            className={cx('add item', { disabled: count === maxCount })}
            onClick={() => onChange(Math.min(maxCount, (count as number) + 1))}
          >
            <Icon icon="arrow-up-border" />
          </div>
          <div
            className={cx('sub item', { disabled: count === minCount })}
            onClick={() => onChange(Math.max(minCount, (count as number) - 1))}
          >
            <Icon icon="arrow-down-border" />
          </div>
        </div>
      ) : (
        <div className="operateWrap h100 flexColumn justifyContentCenter">
          <div className="item" onClick={() => setVisible(true)}>
            <Icon icon="arrow-down-border" />
          </div>
        </div>
      )}
    </SelectCountWrap>
  );
}
