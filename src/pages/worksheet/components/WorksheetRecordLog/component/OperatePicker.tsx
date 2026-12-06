import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const OPTIONS = [
  {
    label: _l('直接更新'),
    value: 1,
  },
  {
    label: _l('执行按钮'),
    value: 3,
  },
  {
    label: _l('触发工作流'),
    value: 2,
  },
  {
    label: _l('审批时填写'),
    value: 7,
  },
  {
    label: _l('其他'),
    value: 8,
  },
];

const OperateWrap = styled.div``;

const OptionWrap = styled.div`
  width: 220px;
  padding: var(--space-4) 0;
  background: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  .optionItem {
    padding: 0 var(--space-5);
    height: 40px;
    cursor: pointer;
    display: flex;
    align-items: center;
    &:hover {
      background: var(--color-background-hover);
    }
  }
`;

interface OperatePickerProps {
  value?: number | undefined;
  onChange: (value: number) => void;
}

function OperatePicker(props: OperatePickerProps) {
  const { value = 0, onChange } = props;
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(OPTIONS.find(l => l.value === value));

  const onSelect = (l: (typeof OPTIONS)[number] | undefined) => {
    setSelected(l);
    setVisible(false);
    onChange(l ? l.value : 0);
  };

  const onClear = (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    onSelect(undefined);
  };

  return (
    <Trigger
      popupVisible={visible}
      onPopupVisibleChange={visible => {
        setVisible(visible);
      }}
      action={['click']}
      popupAlign={{ points: ['tl', 'bl'], offset: [0, 5] }}
      popup={
        <OptionWrap>
          {OPTIONS.map((l, index) => {
            return (
              <div key={index} className="optionItem" onClick={() => onSelect(l)}>
                {l.label}
              </div>
            );
          })}
        </OptionWrap>
      }
    >
      <OperateWrap className={cx('selectOperate', { selectLight: !!selected })}>
        <Icon icon="ads_click" />
        <span className="selectConText">{selected ? selected.label : _l('操作')}</span>
        <Icon icon="arrow-down" style={selected ? {} : { display: 'inline-block' }} />
        {selected && <Icon icon="cancel" onClick={onClear} />}
      </OperateWrap>
    </Trigger>
  );
}

export default OperatePicker;
