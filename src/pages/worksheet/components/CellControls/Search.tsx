import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import retryableComponent from 'src/utils/retryableComponent';
import EditableCellCon from '../EditableCellCon';
import type { RecordRow } from 'src/utils/controlTypes';

const Con = styled(EditableCellCon)`
  > div {
    width: 100%;
  }
  .searchIconBox {
    height: 32px;
    line-height: 32px;
  }
  .ant-select {
    font-size: var(--font-sm);
    .ant-select-suffix {
      height: 30px !important;
      border: none;
      right: 2px !important;
      transform: translateY(2px);
      .searchIconBox {
        height: 28px !important;
        border: none;
      }
    }
  }
  .ant-select {
    --ant-select-background-color: transparent !important;
    --ant-select-background-color: transparent !important;
    --ant-select-border-size: 0 !important;
    box-shadow: none !important;
    --ant-select-background-color: transparent !important;
    --ant-select-background-color: transparent !important;
  }
  .ant-select .ant-select-content:not(.ant-select-open):not(.ant-select-disabled) {
    background: transparent !important;
    background-color: transparent !important;
    border: none !important;
    box-shadow: none !important;
      background: transparent !important;
      background-color: transparent !important;
    height: 32px !important;
    min-height: auto !important;
    padding: 0 6px !important;
    .ant-select-placeholder,
    input {
      font-size: var(--font-sm);
    }
    .ant-select-input,
    .ant-select-placeholder {
      height: 32px !important;
    }
    &:hover {
    }
  }
  ${({ isediting }) =>
    isediting
      ? `
      &.cell.isediting {
        padding: 0px !important;
        padding-right: 0px !important;
      }
  `
      : ''}
  &.hideArrow {
    .ant-select-suffix {
      display: none !important;
    }
  }
`;

type WidgetProps = ComponentProps<typeof import('src/components/Form/DesktopForm/widgets/Search').default>;
type SearchEditorProps = {
  editorProps: WidgetProps;
  getFormData: () => WidgetProps['formData'];
  displayValue: ReactNode;
  onClose: () => void;
};

const SearchEditor = retryableComponent<SearchEditorProps>(
  async () => {
    const { default: Search } = await import(
      /* webpackChunkName: "worksheet-search-editor" */ 'src/components/Form/DesktopForm/widgets/Search'
    );
    return {
      default: ({ editorProps, getFormData }) => <Search {...editorProps} formData={getFormData()} />,
    };
  },
  {
    placeholder: ({ displayValue }) => <span>{displayValue}</span>,
    dismiss: ({ onClose }) => onClose(),
  },
);

function SearchEditSession({
  editorProps,
  getFormData,
  displayValue,
  onClose,
  onChange,
}: Omit<SearchEditorProps, 'onClose' | 'editorProps'> & {
  editorProps: Omit<WidgetProps, 'onChange'>;
  onClose: () => void;
  onChange: WidgetProps['onChange'];
}) {
  const active = useRef(false);
  const currentChange = useRef(onChange);
  const timers = useRef(new Map<ReturnType<typeof setTimeout>, () => void>());
  const invalidate = () => {
    active.current = false;
    timers.current.forEach((_, timer) => clearTimeout(timer));
    timers.current.clear();
  };
  useLayoutEffect(() => {
    currentChange.current = onChange;
  }, [onChange]);
  useLayoutEffect(() => {
    active.current = true;
    return invalidate;
  }, []);
  const close = () => {
    if (!active.current) return;
    invalidate();
    onClose();
  };

  return (
    <div onClick={e => e.stopPropagation()}>
      <SearchEditor
        getFormData={getFormData}
        displayValue={displayValue}
        onClose={close}
        editorProps={{
          ...editorProps,
          onChange: (value: unknown, id?: string) => {
            if (!active.current) return;
            if (!id) {
              currentChange.current(value);
              return;
            }
            const commit = () => {
              timers.current.delete(timer);
              if (active.current) currentChange.current(value, id);
            };
            const timer = setTimeout(commit, 10);
            timers.current.set(timer, commit);
          },
          onVisibleChange: (visible: boolean) => {
            if (visible || !active.current) return;
            // Selection may blur the input immediately after emitting a linked value.
            // Commit values accepted by this editor before closing its own session.
            for (const [timer, commit] of timers.current) {
              clearTimeout(timer);
              commit();
            }
            close();
          },
        }}
      />
    </div>
  );
}

export default function CellSearch(props: {
  cell?: import('src/utils/controlTypes').FormControl;
  worksheetId?: string;
  recordId?: string;
  [key: string]: any;
}) {
  const {
    isediting,
    editable,
    className,
    style,
    cell = {},
    rowFormData,
    updateEditingStatus,
    onClick,
    updateCell,
    updateControlValue,
  } = props;
  const [value, setValue] = useState(cell.value);
  const scope = JSON.stringify([props.worksheetId, props.recordId, cell.controlId]);
  const editScope = useRef<string | null>(null);
  const isCurrentEdit = isediting && (editScope.current === null || editScope.current === scope);
  useLayoutEffect(() => {
    if (!isediting) editScope.current = null;
    else if (editScope.current === null) editScope.current = scope;
  }, [isediting, scope]);
  useEffect(() => {
    setValue(cell.value);
  }, [cell.value]);
  return (
    <Con
      className={cx(className, 'cellControl flexRow', {
        canedit: editable,
        hideArrow: cell.enumDefault === 2 && _.get(cell, 'advancedSetting.clicksearch') === '1',
      })}
      isediting={isCurrentEdit}
      style={style}
      onClick={onClick}
      iconName={'arrow-down-border'}
      onIconClick={() => updateEditingStatus(true)}
    >
      {!isCurrentEdit && <span>{value || ''}</span>}
      {isCurrentEdit && (
          <SearchEditSession
            key={scope}
            displayValue={value || ''}
            onClose={() => updateEditingStatus(false)}
            getFormData={() => (!rowFormData ? null : _.isFunction(rowFormData) ? rowFormData() : rowFormData)}
            editorProps={{
              isCell: true,
              ...cell,
              // The cell injects a numeric display width alongside the persisted string settings.
              advancedSetting: { ...cell.advancedSetting, width: 200 } as unknown as WidgetProps['advancedSetting'],
              ..._.pick(props, ['projectId', 'recordId', 'appId', 'worksheetId', 'viewId']),
              defaultSelectProps: { open: true, popupMatchSelectWidth: 420 },
            }}
            onChange={(value: unknown, id?: string) => {
              if (id) {
                if (typeof value === 'string') {
                  updateControlValue({ controlId: id, value });
                } else if (_.get(value, 'rows')) {
                    updateControlValue({
                      controlId: id,
                      editType: 9,
                      value: JSON.stringify(
                        [
                          {
                            editType: 2,
                            rowid: 'all',
                          },
                        ].concat(
                          (value as { rows: RecordRow[] }).rows.map((row: RecordRow) => ({
                            editType: 0,
                            newOldControl: Object.keys(row)
                              .filter(key => key.length === 24)
                              .map(key => ({ controlId: key, value: row[key] })),
                          })) as unknown as { editType: number; rowid: string }[],
                        ),
                      ),
                    });
                }
              } else {
                updateCell({ value });
                setValue(value as string);
              }
            }}
          />
      )}
    </Con>
  );
}

CellSearch.propTypes = {
  className: string,
  style: shape({}),
  rowHeight: number,
  cell: shape({}),
  onClick: func,
};
