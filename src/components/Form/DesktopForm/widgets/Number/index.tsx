import { useCallback } from 'react';
import { Slider } from 'ming-ui';
import { getAdvanceSetting } from 'src/utils/controlCommon';
import type { FormControl } from 'src/utils/controlTypes';
import { useWidgetEvent } from '../../../core/useFormEventManager';
import Number from './number';

interface NumberWidgetProps extends FormControl {
  disabled?: boolean | undefined;
  formItemId?: string | undefined;
  registerCell?: ((cell: unknown) => void) | undefined;
  getControlRef?: ((controlId?: string) => { handleFocus?(): void; handleBlur?(): void } | undefined) | undefined;
  onChange: (value: unknown) => void;
}

const NumberWidget = (props: NumberWidgetProps) => {
  const {
    disabled,
    advancedSetting: { showtype, numinterval, showinput, min, max, numshow },
    value,
    onChange,
    formItemId,
    registerCell,
    getControlRef = () => {},
    controlId,
  } = props as NumberWidgetProps & { advancedSetting: NonNullable<FormControl['advancedSetting']> };

  useWidgetEvent(
    formItemId,
    useCallback(data => {
      const { triggerType } = data;
      const controlRefs = getControlRef(controlId) || {};
      const { handleFocus, handleBlur } = controlRefs;

      switch (triggerType) {
        case 'trigger_tab_enter':
          handleFocus!();
          break;
        case 'trigger_tab_leave':
          handleBlur!();
          break;
        default:
          break;
      }
    }, []),
  );

  if (showtype === '2') {
    const itemnames = getAdvanceSetting(props, 'itemnames');
    const itemcolor = getAdvanceSetting(props, 'itemcolor');

    return (
      <Slider
        from="recordInfo"
        disabled={disabled}
        itemnames={itemnames}
        itemcolor={itemcolor}
        showInput={showinput === '1'}
        showAsPercent={numshow === '1'}
        barStyle={{ margin: '15px 0' }}
        registerCell={registerCell}
        min={parseFloat(min as string)}
        max={parseFloat(max as string)}
        value={parseFloat(value as string)}
        step={parseFloat(numinterval as string)}
        onChange={value => onChange(value)}
      />
    );
  }

  return <Number {...props} />;
};

export default NumberWidget;
