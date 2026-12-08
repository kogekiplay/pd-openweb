import React, { useEffect, useState } from 'react';
import { Checkbox, Select } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import type { FormControl } from 'src/utils/controlTypes';

const { Option } = Select;

const StyledSelectContainer = styled.div`
  .ant-select:not(.ant-select-customize-input) {
    --ant-select-border-radius: var(--radius-sm);
    --ant-select-border-size: 1px;
    --ant-select-border-color: var(--color-border-secondary);
  }
  .ant-select:not(.ant-select-customize-input) .ant-select-content {
    padding-right: var(--space-6);
  }

  .ant-select-suffix {
    right: 8px;
    color: var(--color-text-placeholder);
  }
`;

const StyledDropdown = styled.div`
  .ant-select-item {
    margin: 0;
  }
  .ant-select-item-option-selected:not(.ant-select-item-option-disabled),
  .ant-select-item-option-active:not(.ant-select-item-option-disabled) {
    background-color: var(--color-background-primary);
  }
  .ant-select-item-option-selected:not(.ant-select-item-option-disabled) .ant-select-item-option-state {
    display: none;
  }
  .ant-select-item-option-disabled {
    opacity: 0.5;
    .ant-checkbox-wrapper {
      cursor: not-allowed;
    }
  }
`;

const StyledTag = styled.span`
  &.ant-select-selection-item {
    background: var(--color-background-disabled);
    border-radius: var(--radius-sm);
    margin-right: var(--space-1);
    padding: 0 var(--space-2);
  }
`;

const CheckboxOption = styled.div`
  display: flex;
  align-items: center;
  padding: 3px 0;
`;

type Props = {
  disabled?: boolean | undefined;
  controls: FormControl[];
  values: string[];
  onChange: (values: string[]) => void;
  max?: number | undefined;
  className?: string | undefined;
  noTxt?: string | undefined;
  keyId?: string | undefined;
  name?: string | undefined;
};

export default function CheckboxSelect(props: Props) {
  const { disabled, controls, onChange, max = 3 } = props;
  const [selectedValues, setSelectedValues] = useState(props.values);

  useEffect(() => {
    setSelectedValues(props.values);
  }, [props.values]);

  const handleChange = (values: string[]) => {
    onChange(values);
  };

  return (
    <StyledSelectContainer className={props.className}>
      <Select
        mode="multiple"
        placeholder={_l('请选择')}
        className="mTop10"
        allowClear
        suffixIcon={<Icon icon="arrow-down-border" className="Font14" />}
        disabled={disabled!}
        value={selectedValues}
        onChange={handleChange}
        style={{ width: '100%' }}
        maxTagCount={max}
        popupRender={menu => <StyledDropdown>{menu}</StyledDropdown>}
        tagRender={props => (
          <StyledTag className="ant-select-selection-item alignItemsCenter">
            <span
              className={cx('ant-select-selection-item-content', { Red: !props.label || props.label === props.value })}
            >
              {props.label === props.value ? _l('已删除') : props.label}
            </span>
            <Icon
              icon="close"
              className="Font14 inlineFlexRow Hand textSecondary hoverColorPrimary"
              onClick={props.onClose}
            />
          </StyledTag>
        )}
        notFoundContent={<span className="textTertiary">{props.noTxt || _l('暂无相关字段')}</span>}
        optionLabelProp="label"
        styles={{ popup: { root: { padding: 0 } } }}
        // 添加以下属性确保箭头显示
        {...{ inputIcon: null }}
      >
        {controls
          .map(o => {
            return { value: o[(props.keyId || 'controlId') as 'controlId'], label: o[(props.name || 'controlName') as 'controlName'] };
          })
          .map(option => (
            <React.Fragment key={option.value}>
              <Option
                value={option.value}
                label={option.label}
                disabled={selectedValues.length >= max && !selectedValues.includes(option.value!)}
              >
                <CheckboxOption>
                  <Checkbox
                    checked={selectedValues.includes(option.value!)}
                    disabled={selectedValues.length >= max && !selectedValues.includes(option.value!)}
                  />
                  <span style={{ marginLeft: 8 }}>{option.label}</span>
                </CheckboxOption>
              </Option>
            </React.Fragment>
          ))}
      </Select>
    </StyledSelectContainer>
  );
}
