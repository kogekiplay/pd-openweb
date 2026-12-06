import { useRef } from 'react';
import { Select } from 'antd';
import styled from 'styled-components';

const SelectWrapper = styled.div`
  .selectItem {
    font-size: var(--font-sm);
    width: ${({ width }) => `${width ? width + 'px' : '100%'} !important`};
    &.ant-select,
    & .ant-select {
      --ant-select-border-size: 1px !important;
      --ant-select-border-color: var(--color-border-tertiary) !important;
      --ant-select-border-radius: var(--radius-sm) !important;
      box-shadow: none !important;
    }
    .ant-select-content {
      min-height: 36px;
      padding: 2px 11px !important;
    }
    &.ant-select-focused {
      &.ant-select,
      & .ant-select {
        --ant-select-border-color: var(--color-primary) !important;
      }
    }
    &.disabled {
      &.ant-select,
      & .ant-select {
        --ant-select-border-size: 0;
      }
    }
  }
`;

type CommonSelectProps = Omit<React.ComponentProps<typeof Select>, 'notFoundContent'> & {
  width?: number | undefined;
  notFoundContent?: React.ReactNode;
};

export default function CommonSelect(props: CommonSelectProps) {
  const { className, notFoundContent, width, ...restProps } = props;
  const selectRef = useRef<HTMLDivElement>(null);

  return (
    <SelectWrapper ref={selectRef} className={className || ''} width={width}>
      <Select
        className="selectItem"
        getPopupContainer={() => selectRef.current!}
        notFoundContent={notFoundContent || _l('暂无数据')}
        {...restProps}
      />
    </SelectWrapper>
  );
}
