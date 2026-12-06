import type { ReactNode } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import DynamicDefaultValue from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue';

interface ProcessInputProps {
  projectId: string;
  action?: number;
  item: { text: ReactNode; required?: boolean };
  inputData: { value?: unknown[]; type: number; enumDefault?: number };
  onChange: (value: unknown) => void;
}

const ProcessWrap = styled.div`
  .Menu.List {
    max-height: max-content;
  }
  .selectOtherFieldContainer {
    ${props => (props.hideDynamicValue ? 'display: none;' : '')}
  }
  .defaultOptionsWrap {
    ${props => (props.hideDynamicValue ? 'margin-right: 0;' : '')}
    background: var(--color-background-primary)
  }
  .cm-editor {
    background: var(--color-background-input) !important;
  }
`;

export default function ProcessInput(props: ProcessInputProps) {
  const { projectId, item, inputData, onChange } = props;
  const { value = [], type, enumDefault } = inputData;
  const hideDynamicValue = _.includes([6, 9, 14, 36], type);
  return (
    <ProcessWrap className="settingItem" hideDynamicValue={hideDynamicValue}>
      <div className="settingTitle Normal">
        {item.text}
        {item.required && <i className="Red">*</i>}
      </div>
      <DynamicDefaultValue
        from={5} // 为了异化默认值其他字段配置
        allControls={[]}
        globalSheetInfo={{
          projectId,
        }}
        hideTitle={true}
        totalWidth={hideDynamicValue}
        data={{
          ...inputData,
          advancedSetting: { defsource: JSON.stringify(value), defaulttype: '' },
          enumDefault: _.includes([26, 27, 48], type) ? 1 : enumDefault,
        }}
        onChange={newData => {
          const defSource = safeParse(_.get(newData, 'advancedSetting.defsource') || '[]');
          onChange(defSource);
        }}
      />
    </ProcessWrap>
  );
}
