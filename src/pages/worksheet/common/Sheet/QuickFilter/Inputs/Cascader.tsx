type CascaderValue = { rowid?: string | undefined; name?: string | undefined };
import type { QuickFilterInputProps, FilterValueProps } from './Areas';
import { arrayOf, func, shape } from 'prop-types';
import styled from 'styled-components';
import CascaderDropdown from 'src/components/Form/DesktopForm/widgets/Cascader';

const Con = styled.div`
  .ant-select-content {
    min-height: 30px !important;
    line-height: 30px;
  }
  .customCascader .cascader-input {
    min-height: 30px;
    .cascader-placeholder {
      line-height: 30px !important;
    }
  }
  .ant-tree-select {
    .ant-select-input {
      height: 30px !important;
    }
    .ant-select-placeholder {
      line-height: 30px !important;
    }
  }

  .customAntSelect:not(.ant-select-open):not(.ant-select-disabled).ant-select,
  .customAntSelect:not(.ant-select-open):not(.ant-select-disabled) .ant-select {
    --ant-select-background-color: transparent !important;
    --ant-select-border-color: var(--color-border-primary) !important;
    --ant-select-background-color: transparent !important;
    --ant-select-border-color: var(--color-text-placeholder) !important;
  }
  .customAntSelect:not(.ant-select-open):not(.ant-select-disabled) .ant-select-content {
    &:hover {
    }
  }
  .customTreeSelect.ant-select-single {
    .ant-select-content,
    .ant-select-selection-item,
    .ant-select-content-value {
      word-wrap: break-word;
      word-break: break-all;
      line-height: 30px !important;
    }
  }
`;

export default function RelateRecord(props: QuickFilterInputProps) {
  const { control, values = [], advancedSetting, onChange = () => {}, enumDefault } = props as FilterValueProps<CascaderValue> & { enumDefault?: number };
  const { allowitem } = advancedSetting || {};
  const isMultiple = enumDefault === 2 || String(allowitem) === '2';

  function handleChange(value: { values: CascaderValue[] }) {
    onChange({
      filterType: props.filterType || 24,
      ...value,
    });
  }

  return (
    <Con>
      <CascaderDropdown
        notLimitCount={true}
        popupAlign={{
          offset: [6, 2],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
        treePopupAlign={{
          offset: [7, -28],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
        onChange={(newSelected: string) => {
          handleChange({
            values: JSON.parse(newSelected || '[]').map((item: { sid?: string | undefined; name?: string | undefined }) => ({ rowid: item.sid, name: item.name })),
          });
        }}
        {...{
          ...control,
          enumDefault: isMultiple ? 2 : 1,
          advancedSetting: {
            ...control.advancedSetting,
            anylevel: '0',
            filters: '[]',
          },
          value: JSON.stringify(values.map(v => ({ sid: v.rowid, name: v.name }))),
        }}
      />
    </Con>
  );
}

RelateRecord.propTypes = {
  values: arrayOf(shape({})),
  control: shape({}),
  advancedSetting: shape({}),
  onChange: func,
};
