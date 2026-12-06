import type { ComponentProps } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import FreeFieldRunner from 'worksheet/common/FreeFieldRunner/FreeFieldRunner';
import { getEnv } from 'src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/util';
import { browserIsMobile } from 'src/utils/common';

type FreeFieldProps = {
  flag?: string | number | boolean | undefined;
  worksheetId?: string | undefined;
  controlId?: string | undefined;
  recordId?: string | undefined;
  disabled?: boolean | undefined;
  value?: unknown;
  formData: FormControl[];
  onChange: (...args: Parameters<NonNullable<RunnerParams['onChange']>>) => void;
  advancedSetting?: { custom_js?: string | undefined; height?: Parameters<NonNullable<RunnerParams['setControlHeight']>>[0] | undefined; reference?: string | undefined } | undefined;
  refreshRecord?: (() => void) | undefined;
  addRefreshEvents?: unknown;
};
type RunnerParams = NonNullable<ComponentProps<typeof FreeFieldRunner>['widgetParams']>;

export default function FreeField(props: FreeFieldProps) {
  const {
    flag,
    worksheetId,
    controlId,
    recordId,
    disabled,
    value,
    formData,
    onChange,
    advancedSetting = {},
    refreshRecord = () => {},
  } = props;
  const cache = useRef<{ disabled?: boolean | undefined }>({});
  const { custom_js: code, height } = advancedSetting;
  const reference = safeParse(advancedSetting.reference, 'array');
  const [controlHeight, setControlHeight] = useState(height);
  useEffect(() => {
    cache.current.disabled = disabled;
  }, [disabled]);
  return (
    <div style={{ height: controlHeight ? `${controlHeight}px` : '200px' }}>
      <FreeFieldRunner
        type="production"
        code={code}
        compReRenderFlag={flag}
        widgetParams={{
          env: getEnv(reference, {
            isMobile: browserIsMobile(),
            isDisabled: disabled,
          }),
          currentControlId: controlId,
          recordId,
          worksheetId,
          value,
          formData: formData.concat([{ controlId: 'rowid', controlName: _l('记录ID'), type: 2, value: recordId }]),
          onChange: (...args) => {
            if (cache.current.disabled) return;
            onChange(...args);
          },
          refreshRecord,
          setControlHeight,
        }}
      />
    </div>
  );
}

FreeField.propTypes = {
  value: PropTypes.any,
  recordId: PropTypes.string,
  onChange: PropTypes.func,
  advancedSetting: PropTypes.object,
  addRefreshEvents: PropTypes.func,
};
