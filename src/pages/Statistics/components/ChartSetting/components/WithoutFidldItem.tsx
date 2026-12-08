import type { FormControl } from 'src/utils/controlTypes';
import { useEffect, useState } from 'react';
import { useDrop } from 'react-dnd';
import cx from 'classnames';
import _ from 'lodash';
import { WIDGETS_TO_API_TYPE_ENUM } from 'src/pages/widgetConfig/config/widget';

type Props = {
  disable?: boolean | undefined;
  allowInput?: boolean | undefined;
  inputValue?: string | number | undefined;
  onChnageInputValue?: ((value: string | number, changed: boolean) => void) | undefined;
  onAddControl?: ((control: FormControl) => void) | undefined;
  onVerification?: ((control: FormControl) => boolean) | undefined;
};

const WithoutFidldItem = (props: Props) => {
  const { disable = false, allowInput, inputValue, onChnageInputValue } = props;
  const [state, setState] = useState(false);
  const [inputVisible, setInputVisible] = useState(false);
  const [collectProps, drop] = useDrop<{ data: FormControl }, void, { isOver: boolean; canDrop: boolean }>({
    accept: 'ChartDnd',
    drop(item) {
      if (item.data.type === WIDGETS_TO_API_TYPE_ENUM.RICH_TEXT) {
        alert(_l('暂不支持统计'), 2);
        return undefined;
      }

      props.onAddControl!(item.data);
      return undefined;
    },
    hover(item) {
      if (collectProps.isOver) {
        const state = item.data.type === WIDGETS_TO_API_TYPE_ENUM.RICH_TEXT ? false : props.onVerification!(item.data);
        setState(state);
      }

      return undefined;
    },
    collect: monitor => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  });
  const stateClassName = collectProps.isOver ? (state ? 'succeeFidldItem' : 'errorFidldItem') : '';

  const handleSave = (e: { target: EventTarget | null }) => {
    let { value }: { value: string | number } = e.target as HTMLInputElement;

    if (value !== '') {
      value = Number(value);
      value = isNaN(value) ? 0 : value;
    } else {
      value = '';
    }

    onChnageInputValue!(value, inputValue === value ? false : true);
    setInputVisible(_.isNumber(value) ? true : false);
  };

  useEffect(() => {
    setInputVisible(_.isNumber(inputValue) ? true : false);
  }, [inputValue]);

  return (
    <div
      ref={el => { drop(el); }}
      className={cx(
        'flexRow valignWrapper withoutFidldItem',
        { withoutValueItem: inputVisible, disable },
        stateClassName,
      )}
      onClick={() => {
        if (allowInput) {
          setInputVisible(true);
        }
      }}
    >
      {inputVisible ? (
        <input
          name="withoutFidldItem"
          autoComplete="off"
          // autoFocus={true}
          defaultValue={inputValue}
          // onChange={(e) => {
          //   const { value } = e.target;
          //   onChnageInputValue(value, value ? false : true);
          // }}
          onBlur={handleSave}
          onKeyDown={event => {
            event.which === 13 && handleSave(event);
          }}
        />
      ) : allowInput ? (
        _l('输入固定值或选择动态值')
      ) : (
        _l('从左侧拖拽添加字段')
      )}
    </div>
  );
};

export default WithoutFidldItem;
