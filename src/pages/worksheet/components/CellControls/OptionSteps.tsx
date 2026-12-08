import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useKey } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import { bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Steps } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import { getOptionChipStyle } from 'src/utils/optionColor';
import { FROM } from './enum';

type StepOption = { key: string; value: string; color?: string; isDeleted?: boolean; hide?: boolean };
type StepCell = { options?: StepOption[]; enumDefault2?: number; value?: any; required?: boolean; [field: string]: any };
interface StepsHandle { handleTableKeyDown(event: KeyboardEvent): void }

function getOptionStyle(option: StepOption, cell: StepCell) {
  // 选项色是用户自选的业务数据，配色交给 getOptionChipStyle（底 = 选的颜色，字色按对比度挑），
  // 见 src/utils/optionColor.ts。
  return cell.enumDefault2 === 1 && option.color ? getOptionChipStyle(option.color) : {};
}

const Con = styled.div`
  padding: 7px 6px !important;
  &:hover {
    ${({ tableType }) => (tableType !== 'classic' ? 'padding-right: 34px;' : '')}
    .OperateIcon {
      display: inline-block;
    }
  }
`;

const EditingCon = styled.div`
  padding: 7px 6px;
  background: var(--color-background-primary);
  box-shadow: inset 0 0 0 2px var(--color-primary-focus) !important;
`;

const OperateIcon = styled.div`
  display: none;
  margin-top: -2px;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  background: var(--color-background-primary);
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: var(--font-lg);
  cursor: pointer;
`;

function OptionsSteps(props: { cell?: StepCell; [prop: string]: any }, ref: import('react').ForwardedRef<unknown>) {
  const {
    tableType,
    recordId,
    className,
    style,
    from,
    rowIndex,
    mode,
    cell = {},
    rowHeight = 34,
    isediting,
    editable,
    onClick,
    updateEditingStatus,
    updateCell,
    onValidate,
  } = props;
  const { options, enumDefault2, value } = cell as StepCell & { options: StepOption[] };
  const cache = useRef<{ isediting?: boolean | undefined }>({});
  useImperativeHandle(ref as import('react').ForwardedRef<StepsHandle>, () => ({
    handleTableKeyDown(e: KeyboardEvent) {
      const selectedIndex = _.findIndex(options, { key: safeParse(value)[0] });

      if (e.key === 'Escape') {
        updateEditingStatus(false);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.stopPropagation();
        e.preventDefault();

        // 过滤删除和隐藏的
        const filterOptions = options!.filter(i => !i.isDeleted && (i.key === safeParse(value)[0] || !i.hide));
        if (!filterOptions.length) return;

        let nextIndex = selectedIndex + (e.key === 'ArrowUp' ? -1 : 1);

        if (nextIndex < 0) {
          nextIndex = 0;
        }

        if (nextIndex > options.length - 1) {
          nextIndex = options.length - 1;
        }

        if (options[nextIndex]) {
          const newValue = JSON.stringify([options[nextIndex]!.key]);
          updateCell({ value: newValue });

          if (_.isFunction(onValidate)) {
            onValidate(newValue);
          }
        }
      }
    },
  }));
  useEffect(() => {
    cache.current.isediting = isediting;
  }, [isediting]);
  useKey('Backspace', () => {
    if (editable && cache.current.isediting && !cell.required) {
      updateCell({ value: '' });
    }
  });

  if (from === FROM.CARD || mode === 'mobileSub') {
    const option = (_.find(options, op => op.key === JSON.parse(value || '[]')[0]) || {}) as StepOption;
    return (
      <div className="cellOptions cellControl w100">
        <span
          className="cellOption ellipsis"
          style={Object.assign(
            {},
            { ...getOptionStyle(option, cell), margin: '0px var(--space-1) 0px 0px', maxWidth: '100%' },
          )}
        >
          {option.value}
        </span>
      </div>
    );
  }

  const sliderComp = (
    <Steps
      tipDirection={rowIndex === 0 ? 'bottom' : undefined}
      disabled={!editable}
      showSelected={!isediting && rowHeight < 50}
      showTip={editable}
      showScaleText={isediting || rowHeight > 50}
      value={JSON.parse(value || '[]')[0]}
      data={{ options, enumDefault2 }}
      onChange={(v: string) => {
        const newValue = JSON.stringify(v ? [v] : []);
        updateCell({ value: newValue });
        // 单选步骤通过点击即时提交，不走输入/失焦校验流程；必填报错后重新选择需主动重新校验，
        // 以清掉持久化在 cellErrors 中的旧错误，否则错误状态不会重置。
        if (_.isFunction(onValidate)) {
          onValidate(newValue);
        }
      }}
    />
  );

  if (isediting) {
    return (
      <Trigger
        popup={
          <ClickAway
            onClickAway={() => {
              updateEditingStatus(false);
            }}
          >
            <EditingCon style={{ width: style.width, minHeight: style.height }}>{sliderComp}</EditingCon>
          </ClickAway>
        }
        getPopupContainer={() => document.body}
        popupClassName="filterTrigger"
        popupVisible={isediting}
        autoDestroy
        popupAlign={{
          points: ['tl', 'tl'],
        }}
      >
        <div className={className} style={style} onClick={onClick} />
      </Trigger>
    );
  }

  return (
    <Con
      className={cx(className, 'cellControl flexRow', {
        canedit: editable,
      })}
      tableType={tableType}
      style={style}
      onClick={onClick}
    >
      <div className="flex">{recordId !== 'empty' && !/^empty/.test(recordId) && sliderComp}</div>
      {editable && (
        <OperateIcon className="editIcon OperateIcon">
          <Icon
            icon="edit"
            className="hoverColorPrimary"
            onClick={e => {
              e.stopPropagation();
              updateEditingStatus(true);
            }}
          />
        </OperateIcon>
      )}
    </Con>
  );
}

OptionsSteps.propTypes = {
  className: string,
  style: shape({}),
  rowIndex: number,
  cell: shape({}),
  isediting: bool,
  editable: bool,
  onClick: func,
  popupContainer: func,
  updateEditingStatus: func,
  updateCell: func,
};

export default forwardRef(OptionsSteps);
